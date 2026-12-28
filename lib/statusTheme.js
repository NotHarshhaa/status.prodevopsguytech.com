/** Shared status page design tokens & helpers (Statuspage / GitHub Status style) */

export const SITE_GROUPS = [
  {
    id: "platform",
    name: "Core Platform",
    description: "Primary community and learning portals",
    siteIds: ["main", "projects", "docs", "repos", "jobs"],
  },
  {
    id: "content",
    name: "Content & Blogs",
    description: "Articles, guides, and interview resources",
    siteIds: ["blog", "cloud", "cheatsheet", "interviews"],
  },
  {
    id: "tools",
    name: "Tools & Labs",
    description: "Engineering labs, utilities, and monitoring",
    siteIds: [
      "docker2k8s",
      "devopstools",
      "monitoring",
    ],
  },
];

export const OVERALL_STATUS = {
  operational: {
    label: "All Systems Operational",
    shortLabel: "Operational",
    description: "All services are running smoothly.",
    hero: "bg-status-operational",
    text: "text-white",
    dot: "bg-white",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
  },
  degraded: {
    label: "Degraded Performance",
    shortLabel: "Degraded",
    description: "Some services are experiencing issues.",
    hero: "bg-status-degraded",
    text: "text-white",
    dot: "bg-white",
    badge: "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
  },
  outage: {
    label: "Major Service Outage",
    shortLabel: "Outage",
    description: "One or more services are unavailable.",
    hero: "bg-status-outage",
    text: "text-white",
    dot: "bg-white",
    badge: "bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800",
  },
  maintenance: {
    label: "Scheduled Maintenance",
    shortLabel: "Maintenance",
    description: "Planned maintenance is in progress.",
    hero: "bg-status-maintenance",
    text: "text-white",
    dot: "bg-white",
    badge: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800",
  },
};

export const COMPONENT_STATUS = {
  operational: {
    label: "Operational",
    dot: "bg-status-dot-operational",
    text: "text-emerald-700 dark:text-emerald-400",
  },
  degraded: {
    label: "Degraded Performance",
    dot: "bg-status-dot-degraded",
    text: "text-amber-700 dark:text-amber-400",
  },
  outage: {
    label: "Major Outage",
    dot: "bg-status-dot-outage",
    text: "text-red-700 dark:text-red-400",
  },
  maintenance: {
    label: "Under Maintenance",
    dot: "bg-status-dot-maintenance",
    text: "text-blue-700 dark:text-blue-400",
  },
  unknown: {
    label: "Unknown",
    dot: "bg-status-dot-unknown",
    text: "text-neutral-500 dark:text-neutral-400",
  },
};

export function getOverallStatus(sites = []) {
  if (!sites.length) return "operational";
  if (sites.some((s) => s.status === "outage")) return "outage";
  if (sites.some((s) => s.status === "maintenance")) return "maintenance";
  if (sites.some((s) => s.status === "degraded")) return "degraded";
  return "operational";
}

export function groupSites(sites = []) {
  const byId = Object.fromEntries(sites.map((s) => [s.id, s]));
  const grouped = SITE_GROUPS.map((group) => ({
    ...group,
    sites: group.siteIds.map((id) => byId[id]).filter(Boolean),
  })).filter((g) => g.sites.length > 0);

  const assigned = new Set(SITE_GROUPS.flatMap((g) => g.siteIds));
  const ungrouped = sites.filter((s) => !assigned.has(s.id));
  if (ungrouped.length) {
    grouped.push({
      id: "other",
      name: "Other Services",
      description: "Additional monitored endpoints",
      sites: ungrouped,
    });
  }

  return grouped;
}

/**
 * Build one entry per UTC day (history is recorded by UTC date).
 * Days without recorded checks are "unknown" rather than assumed healthy.
 */
export function generateUptimeHistory(
  siteId,
  currentStatus = "operational",
  days = 90,
  realDailyData = null,
) {
  const now = Date.now();

  return Array.from({ length: days }, (_, index) => {
    const daysAgo = days - 1 - index;
    const dateKey = new Date(now - daysAgo * 86400000).toISOString().slice(0, 10);
    const entry = {
      date: `${dateKey}T00:00:00.000Z`,
      dateKey,
      status: "unknown",
      uptime: null,
      checks: 0,
      operational: 0,
      avgResponseTime: null,
    };

    const record = realDailyData?.[dateKey];
    if (record?.checks > 0) {
      entry.checks = record.checks;
      entry.operational = record.operational || 0;
      entry.avgResponseTime = record.avgResponseTime ?? null;
      entry.status =
        record.outage > 0
          ? "outage"
          : record.degraded > 0
            ? "degraded"
            : "operational";
    } else if (daysAgo === 0 && COMPONENT_STATUS[currentStatus] && currentStatus !== "unknown") {
      // Nothing recorded yet today: use the live check
      entry.checks = 1;
      entry.operational = currentStatus === "operational" ? 1 : 0;
      entry.status = currentStatus;
    }

    if (entry.checks) {
      entry.uptime = Math.round((entry.operational / entry.checks) * 1000) / 10;
    }
    return entry;
  });
}

/** Share of recorded checks that were operational, or null without data */
export function getUptimePercent(history = []) {
  const checks = history.reduce((sum, d) => sum + d.checks, 0);
  if (!checks) return null;
  const operational = history.reduce((sum, d) => sum + d.operational, 0);
  return Math.round((operational / checks) * 1000) / 10;
}

/** Uptime of one site over a period, or null without data */
export function getSiteUptime(site, historical, days = 90) {
  return getUptimePercent(
    generateUptimeHistory(site.id, site.status, days, historical?.daily?.[site.id]),
  );
}

/** Mean uptime across sites that have data, or null */
export function getAverageUptime(sites = [], historical, days = 90) {
  const values = sites
    .map((s) => getSiteUptime(s, historical, days))
    .filter((v) => v != null);
  if (!values.length) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

export function formatUptime(value) {
  return value == null ? "—" : `${value}%`;
}

/** Tooltip text for one day of history */
export function describeDay(day) {
  const date = new Date(day.date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  if (!day.checks) return `${date}: No data recorded`;
  const label = COMPONENT_STATUS[day.status]?.label || day.status;
  const checks = `${day.checks} check${day.checks > 1 ? "s" : ""}`;
  const latency = day.avgResponseTime ? `, ${day.avgResponseTime}ms avg` : "";
  return `${date}: ${label} (${day.uptime}% uptime, ${checks}${latency})`;
}

export function formatRelativeTime(date) {
  const d = date instanceof Date ? date : new Date(date);
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateTime(date) {
  return new Date(date).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    // Fixed zone: server and browser must render the same text
    timeZone: "UTC",
    timeZoneName: "short",
  });
}
