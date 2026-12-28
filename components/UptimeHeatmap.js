import React, { useMemo } from "react";
import {
  generateUptimeHistory,
  getUptimePercent,
  getAverageUptime,
  formatUptime,
  describeDay,
} from "../lib/statusTheme";

const DAYS_TO_SHOW = 90;

// Use inline style colors to avoid Tailwind generating 1k+ class combinations at runtime
const STATUS_COLORS = {
  operational: { light: "#34c759", dark: "#30d158" },
  degraded: { light: "#ff9f0a", dark: "#ff9f0a" },
  outage: { light: "#ff3b30", dark: "#ff453a" },
  maintenance: { light: "#0a84ff", dark: "#0a84ff" },
  default: { light: "#e5e5ea", dark: "#3a3a3c" },
};

// Pure CSS square — NO framer-motion, NO JS hover listener
const HeatSquare = ({ day, isDark }) => {
  const colors = STATUS_COLORS[day.status] || STATUS_COLORS.default;
  return (
    <div
      title={describeDay(day)}
      style={{
        backgroundColor: isDark ? colors.dark : colors.light,
        flex: "1 1 0",
        height: "16px",
        borderRadius: "2px",
        cursor: "default",
        transition: "opacity 0.15s ease, transform 0.15s ease",
      }}
      className="heat-square"
    />
  );
};

const UptimeHeatmap = ({ sites = [], historical = null, isDarkMode = false }) => {
  const siteHistories = useMemo(
    () =>
      sites.map((site) => ({
        ...site,
        history: generateUptimeHistory(
          site.id,
          site.status,
          DAYS_TO_SHOW,
          historical?.daily?.[site.id],
        ),
      })),
    [sites, historical],
  );

  const overallUptime = getAverageUptime(sites, historical, DAYS_TO_SHOW);

  if (!sites.length) return null;

  return (
    <div
      className="status-card-static p-[22px]"
    >
      <div className="flex items-baseline justify-between gap-4 mb-3">
        <h3 className="text-base font-semibold">All services</h3>
        <span className="text-sm font-semibold text-green-600 dark:text-green-400">
          {overallUptime == null ? "No data" : `${formatUptime(overallUptime)} uptime`}
        </span>
      </div>

      {/* Legend — plain divs, no motion */}
      <div className="flex flex-wrap items-center gap-3 mb-4 text-xs text-gray-500 dark:text-gray-400">
        {[
          { label: "Operational", color: "bg-green-500 dark:bg-green-400" },
          { label: "Degraded", color: "bg-amber-500" },
          { label: "Outage", color: "bg-red-500" },
          { label: "Maintenance", color: "bg-blue-500 dark:bg-blue-400" },
          { label: "No data", color: "bg-[var(--no-data)]" },
        ].map(({ label, color }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className={`h-3 w-3 rounded-sm ${color}`} />
            <span>{label}</span>
          </div>
        ))}
      </div>

      {/* Heatmap — horizontally scrollable, no motion on individual squares */}
      <div className="overflow-x-auto pb-2" style={{ overflowY: "visible" }}>
        <div style={{ minWidth: Math.max(DAYS_TO_SHOW * 10, 400) }}>
          <div className="space-y-[5px]">
            {siteHistories.map((site) => {
              return (
                <div key={site.id} className="flex items-center gap-2">
                  {/* Site label */}
                  <div className="w-28 sm:w-36 flex-shrink-0 text-left">
                    <span className="text-xs text-gray-600 dark:text-gray-400 truncate block">
                      {site.name}
                    </span>
                  </div>

                  {/* Squares row — pure CSS, zero JS per square */}
                  <div className="flex gap-[2px] flex-1">
                    {site.history.map((day, di) => (
                      <HeatSquare
                        key={di}
                        day={day}
                        isDark={isDarkMode}
                      />
                    ))}
                  </div>

                  {/* Uptime % */}
                  <div className="w-12 flex-shrink-0 text-right">
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      {formatUptime(getUptimePercent(site.history))}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Date axis */}
          <div className="flex items-center gap-2 mt-2">
            <div className="w-28 sm:w-36 flex-shrink-0" />
            <div className="flex-1 flex justify-between text-xs text-[var(--text-muted)]">
              <span>90 days ago</span>
              <span>60 days ago</span>
              <span>30 days ago</span>
              <span>Today</span>
            </div>
            <div className="w-12 flex-shrink-0" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default UptimeHeatmap;
