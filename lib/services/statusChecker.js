/**
 * StatusChecker Service
 *
 * This service fetches real-time status data for websites by making HTTP requests
 * and analyzing response times, status codes, and connectivity.
 */

import axios from 'axios';
import https from 'https';
import { checkSSLCertificate } from './sslChecker';
import { estimateTiming, hourKeyToISO } from '../utils/telemetry';

// Browser-like User-Agents only — bot UAs trigger Vercel/Hashnode protection
const userAgents = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:121.0) Gecko/20100101 Firefox/121.0',
];

const BROWSER_HEADERS = {
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Cache-Control': 'no-cache',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Upgrade-Insecure-Requests': '1',
};

function getBrowserHeaders() {
  return {
    ...BROWSER_HEADERS,
    'User-Agent': getNextUserAgent(),
  };
}

/** Vercel bot protection returns 429 with a challenge token — site is up, bots are blocked */
function isVercelBotChallenge(response) {
  return (
    response?.status === 429 &&
    (response.headers?.['x-vercel-challenge-token'] ||
      response.headers?.['X-Vercel-Challenge-Token'])
  );
}

let currentUAIndex = 0;

// Function to get next User-Agent
function getNextUserAgent() {
  const ua = userAgents[currentUAIndex];
  currentUAIndex = (currentUAIndex + 1) % userAgents.length;
  return ua;
}

// Simple in-memory cache for status results
const statusCache = new Map();
const CACHE_TTL = 30 * 1000; // 30 seconds, matching the all-sites cache in the API

// Recent measured response times per site (lives as long as the server process)
const latencySamples = new Map();

/**
 * Get cached status for a site if it's still valid
 * @param {string} siteId - Site identifier
 * @returns {Object|null} - Cached status or null if expired/not found
 */
function getCachedStatus(siteId) {
  const cached = statusCache.get(siteId);
  if (cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
    return cached.data;
  }
  return null;
}

/**
 * Cache status result for a site
 * @param {string} siteId - Site identifier
 * @param {Object} statusData - Status data to cache
 */
function setCachedStatus(siteId, statusData) {
  statusCache.set(siteId, {
    data: statusData,
    timestamp: Date.now()
  });
}

// Create an axios instance with configurations optimized for status checks
const statusAxios = axios.create({
  timeout: 10000, // 10 second timeout
  validateStatus: status => true, // Don't reject any status codes to analyze them manually
  httpsAgent: new https.Agent({
    rejectUnauthorized: false // Allow self-signed certificates for checking
  })
});

/**
 * Sleep function for delaying retries
 * @param {number} ms - Milliseconds to sleep
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Requests one endpoint and times only the request that answered.
 * HEAD is tried first; GET is used when HEAD fails or is rejected.
 */
async function probeEndpoint(site, endpoint) {
  const request = async (method, timeout) => {
    const startedAt = Date.now();
    const response = await statusAxios.request({
      method,
      url: site.url + endpoint,
      timeout,
      headers: getBrowserHeaders(),
      maxRedirects: 5,
    });
    return { response, responseTime: Date.now() - startedAt };
  };

  // Bot-protected sites (Hashnode on Vercel) block HEAD — use GET only
  if (!site.botProtected) {
    try {
      const result = await request('head', 5000);
      const code = result.response.status;
      if (code < 400 || code === 429) return result;
    } catch {
      // Fall through to GET
    }
  }
  return request('get', 6000);
}

/** Maps an HTTP response to a service status */
function classifyResponse(statusCode, responseTime) {
  if (statusCode >= 500) return { status: 'outage', statusText: 'Server Error' };
  if (statusCode === 429) return { status: 'degraded', statusText: 'Rate Limited' };
  if (statusCode >= 400) return { status: 'degraded', statusText: 'Client Error' };
  if (statusCode < 200 || statusCode >= 300) {
    return { status: 'degraded', statusText: 'Unusual Response' };
  }
  if (responseTime > 3000) return { status: 'degraded', statusText: 'Slow Response' };
  return { status: 'operational', statusText: 'Operational' };
}

/** Probes one endpoint and describes the outcome; never throws */
async function checkEndpoint(site, endpoint) {
  try {
    const { response, responseTime } = await probeEndpoint(site, endpoint);
    const statusCode = response.status;
    const healthy = statusCode >= 200 && statusCode < 300;
    // Vercel bot challenge = site is up, automated checks are blocked
    const challenged = isVercelBotChallenge(response);
    const up = healthy || challenged;

    return {
      ...(challenged
        ? { status: 'operational', statusText: 'Operational' }
        : classifyResponse(statusCode, responseTime)),
      statusCode,
      responseTime,
      error: up ? null : `HTTP ${statusCode}`,
      workingEndpoint: up ? endpoint : null,
    };
  } catch (err) {
    return {
      status: 'outage',
      statusText: 'Unreachable',
      statusCode: null,
      responseTime: null,
      error: err.message,
      workingEndpoint: null,
    };
  }
}

/**
 * Probes a site's main page, then all of its endpoints at once if that is not
 * healthy, so one hanging path neither hides a working one nor adds up timeouts.
 * The first healthy endpoint wins; otherwise the main page's result is reported.
 * Only transient failures are retried further.
 */
async function probeSite(site) {
  const endpoints = site.healthEndpoints || ['/'];
  const maxRetries = 1;
  let result = await checkEndpoint(site, endpoints[0]);

  for (let attempt = 1; attempt <= maxRetries && !result.workingEndpoint; attempt++) {
    const { statusCode } = result;
    const transient = statusCode === null || statusCode === 429 || statusCode >= 500;
    const untriedEndpoints = attempt === 1 && endpoints.length > 1;
    if (!transient && !untriedEndpoints) break;
    if (transient) await sleep(Math.pow(2, attempt - 1) * 500);

    const results = await Promise.all(endpoints.map(endpoint => checkEndpoint(site, endpoint)));
    result = results.find(r => r.workingEndpoint) || results[0];
  }

  return result;
}

/**
 * Checks the status of a single site
 * @param {Object} site - Site object with url and id
 * @param {boolean} forceCheck - Skip cache and force a new check
 * @returns {Promise<Object>} - Status information
 */
export async function checkSiteStatus(site, forceCheck = false) {
  // Check cache first unless force check is enabled
  if (!forceCheck) {
    const cached = getCachedStatus(site.id);
    if (cached) {
      return { ...cached, fromCache: true };
    }
  }

  const [probe, sslInfo] = await Promise.all([
    probeSite(site),
    checkSSLCertificate(site.url, 4000),
  ]);
  const { statusCode, responseTime, error, workingEndpoint } = probe;
  let { status, statusText } = probe;

  if (sslInfo?.isExpired) {
    status = 'outage';
    statusText = 'SSL Certificate Expired';
  } else if (sslInfo?.isExpiringSoon && status === 'operational') {
    status = 'degraded';
    statusText = `SSL Expiring (${sslInfo.daysRemaining}d)`;
  }

  // Estimated breakdown of the measured total (phases are not timed individually)
  const timing = estimateTiming(responseTime);

  // Keep the latest measured samples for the sparkline
  const latencyHistory = [...(latencySamples.get(site.id) || [])];
  if (responseTime != null) latencyHistory.push(responseTime);
  latencyHistory.splice(0, Math.max(0, latencyHistory.length - 12));
  latencySamples.set(site.id, latencyHistory);

  // Create result object
  const result = {
    id: site.id,
    name: site.name,
    url: site.url,
    description: site.description,
    status,
    statusText,
    statusCode,
    responseTime,
    timing,
    latencyHistory,
    error,
    workingEndpoint,
    ssl: sslInfo,
    lastChecked: new Date(),
    fromCache: false
  };

  // Cache the result
  setCachedStatus(site.id, result);

  return result;
}

/**
 * Checks the status of all sites in parallel
 * @param {Array} sites - Array of site objects
 * @param {boolean} forceCheck - Skip cache and force new checks
 * @returns {Promise<Array>} - Array of status information
 */
export async function checkAllSites(sites, forceCheck = false) {
  try {
    const statusPromises = sites.map(site => checkSiteStatus(site, forceCheck));
    return await Promise.all(statusPromises);
  } catch (error) {
    console.error('Error checking sites:', error);
    return [];
  }
}

/**
 * Gets recorded history for a site. Returns empty lists when nothing was recorded.
 * @param {string} siteId - Site identifier
 * @param {Object} historical - Historical object from status-data.json
 * @returns {Object} - { hourlyData, dailyData, daily }
 */
export function getSiteHistory(siteId, historical = null) {
  const hourly = historical?.hourly?.[siteId] || {};
  const daily = historical?.daily?.[siteId] || {};
  const byTime = (a, b) => new Date(a.timestamp) - new Date(b.timestamp);

  return {
    hourlyData: Object.entries(hourly)
      .map(([key, data]) => ({
        timestamp: hourKeyToISO(key),
        status: data.status || 'unknown',
        responseTime: data.responseTime ?? null,
      }))
      .sort(byTime),
    dailyData: Object.entries(daily)
      .map(([date, data]) => ({
        timestamp: `${date}T00:00:00Z`,
        uptime: data.uptime ?? null,
        avgResponseTime: data.avgResponseTime ?? null,
      }))
      .sort(byTime),
    daily,
  };
}

/**
 * Calculates overall system health metrics
 * @param {Array} siteStatuses - Array of site status objects
 * @returns {Object} - Health metrics
 */
export function calculateSystemHealth(siteStatuses) {
  if (!siteStatuses || siteStatuses.length === 0) {
    return {
      status: 'unknown',
      operationalPercentage: 0,
      averageResponseTime: 0,
      sitesWithIssues: []
    };
  }

  const operationalCount = siteStatuses.filter(site => site.status === 'operational').length;
  const operationalPercentage = Math.round((operationalCount / siteStatuses.length) * 100);

  // Calculate average response time for operational sites
  const operationalSites = siteStatuses.filter(site => site.status === 'operational');
  const totalResponseTime = operationalSites.reduce((sum, site) => sum + (site.responseTime || 0), 0);
  const averageResponseTime = operationalSites.length > 0
    ? Math.round(totalResponseTime / operationalSites.length)
    : 0;

  // Get sites with issues
  const sitesWithIssues = siteStatuses
    .filter(site => site.status !== 'operational')
    .map(site => ({
      id: site.id,
      name: site.name,
      status: site.status,
      statusText: site.statusText
    }));

  // Determine overall status
  let status = 'operational';
  if (siteStatuses.some(site => site.status === 'outage')) {
    status = 'outage';
  } else if (siteStatuses.some(site => site.status === 'degraded')) {
    status = 'degraded';
  }

  return {
    status,
    operationalPercentage,
    averageResponseTime,
    sitesWithIssues,
    totalSites: siteStatuses.length
  };
}
