import fs from "fs";
import path from "path";
import {
  checkSiteStatus,
  checkAllSites,
  calculateSystemHealth,
  getSiteHistory,
} from "../../lib/services/statusChecker";
import { getRecentLatency } from "../../lib/utils/telemetry";
import sitesConfig from "../../lib/sitesConfig";

// Cache the status results to prevent excessive requests
let cachedResults = null;
let lastChecked = null;
const CACHE_DURATION = 30000; // 30 seconds
const MIN_FORCED_INTERVAL = 10000; // Visitors can't trigger probes more often than this
let pendingCheck = null; // Concurrent requests share one round of probes

function refreshAllSites() {
  if (!pendingCheck) {
    pendingCheck = checkAllSites(sitesConfig, true)
      .then((results) => {
        if (!results.length) throw new Error("No status results");
        cachedResults = results.map((site) => ({
          ...site,
          icon: sitesConfig.find((s) => s.id === site.id)?.iconName || "Monitor",
        }));
        lastChecked = new Date();
      })
      .finally(() => {
        pendingCheck = null;
      });
  }
  return pendingCheck;
}

/** Prefix live samples with recorded history when the process has few of its own */
function withLatencyHistory(site, historical) {
  const samples = site.latencyHistory || [];
  const recorded = getRecentLatency(historical, site.id);
  return { ...site, latencyHistory: [...recorded, ...samples].slice(-12) };
}

function getStaticHistoricalData() {
  try {
    const dataFilePath = path.join(process.cwd(), "public", "status-data.json");
    if (fs.existsSync(dataFilePath)) {
      const parsed = JSON.parse(fs.readFileSync(dataFilePath, "utf8"));
      return parsed.historical || null;
    }
  } catch (e) {}
  return null;
}

export default async function handler(req, res) {
  // Check if we need to refresh the cache
  const now = new Date();
  const age = lastChecked ? now - lastChecked : Infinity;
  const shouldRefreshCache = !cachedResults || age > CACHE_DURATION;

  // Return the requested data
  const { siteId, refresh } = req.query;

  // Force refresh if requested
  const forceRefresh = refresh === "true" && age > MIN_FORCED_INTERVAL;
  const staticHistorical = getStaticHistoricalData();

  try {
    // For individual site checks
    if (siteId) {
      const siteConfig = sitesConfig.find((s) => s.id === siteId);

      if (!siteConfig) {
        return res.status(404).json({ error: "Site not found" });
      }

      // Check if we can use cached data for this site
      let siteData = null;
      if (!forceRefresh && cachedResults && !shouldRefreshCache) {
        const cachedSite = cachedResults.find((s) => s.id === siteId);
        if (cachedSite) {
          siteData = cachedSite;
        }
      }

      if (!siteData) {
        const siteStatus = await checkSiteStatus(siteConfig);
        siteData = {
          ...siteConfig,
          ...siteStatus,
          id: siteConfig.id,
          icon: siteConfig.iconName || "Monitor",
        };
      }

      const history = getSiteHistory(siteConfig.id, staticHistorical);
      return res.status(200).json({
        site: withLatencyHistory(siteData, staticHistorical),
        history,
      });
    }

    // For all sites
    if (forceRefresh || shouldRefreshCache) {
      await refreshAllSites();
    }

    // Calculate overall system health metrics
    const healthMetrics = calculateSystemHealth(cachedResults);

    // Return all sites with health metrics and historical data
    return res.status(200).json({
      timestamp: lastChecked,
      overall: healthMetrics.status,
      metrics: healthMetrics,
      sites: cachedResults.map((s) => withLatencyHistory(s, staticHistorical)),
      historical: staticHistorical,
      lastChecked,
    });
  } catch (error) {
    console.error("Error in status API:", error);
    return res.status(500).json({
      error: "Failed to check site status",
      message: error.message,
    });
  }
}
