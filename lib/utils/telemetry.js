/** Shared helpers for recorded telemetry */

/** History keys look like "2026-10-08T16", which Date cannot parse on its own */
export function hourKeyToISO(key) {
  return /T\d{2}$/.test(key) ? `${key}:00:00Z` : key;
}

/** Recorded response times from the last 48 hours, oldest first */
export function getRecentLatency(historical, siteId, limit = 12) {
  const cutoff = Date.now() - 48 * 60 * 60 * 1000;
  return Object.entries(historical?.hourly?.[siteId] || {})
    .map(([key, entry]) => [Date.parse(hourKeyToISO(key)), entry.responseTime])
    .filter(([time, value]) => time >= cutoff && typeof value === "number")
    .sort((a, b) => a[0] - b[0])
    .slice(-limit)
    .map(([, value]) => value);
}

/** Rough split of a measured total; the phases are not timed individually */
export function estimateTiming(total) {
  if (total == null) return null;
  const dns = Math.round(total * 0.1);
  const tcp = Math.round(total * 0.16);
  const tls = Math.round(total * 0.24);
  return { dns, tcp, tls, ttfb: total - dns - tcp - tls, total };
}
