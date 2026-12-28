import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Server,
  Globe,
  ShieldCheck,
  ShieldAlert,
  Clock,
  ExternalLink,
  Zap,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Filter,
} from "lucide-react";
import LatencySparkline from "./LatencySparkline";
import { COMPONENT_STATUS, formatRelativeTime } from "../lib/statusTheme";

const REGIONS = [
  { id: "all", label: "All Regions" },
  { id: "global", label: "Global Edge CDN" },
  { id: "us-east-1", label: "US East (N. Virginia)" },
  { id: "eu-central-1", label: "EU Central (Frankfurt)" },
  { id: "ap-south-1", label: "AP South (Mumbai)" },
];

export default function AWSHealthMatrix({ sites = [] }) {
  const [selectedRegion, setSelectedRegion] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Assign simulated distributed edge regions to sites
  const matrixData = useMemo(() => {
    const regionMap = [
      "global",
      "us-east-1",
      "eu-central-1",
      "ap-south-1",
      "global",
      "us-east-1",
      "eu-central-1",
      "ap-south-1",
    ];

    return sites.map((site, idx) => {
      const regionId = regionMap[idx % regionMap.length];
      const regionLabel =
        REGIONS.find((r) => r.id === regionId)?.label || "Global Edge CDN";

      return {
        ...site,
        regionId,
        regionLabel,
      };
    });
  }, [sites]);

  const filteredData = useMemo(() => {
    return matrixData.filter((item) => {
      const matchRegion =
        selectedRegion === "all" || item.regionId === selectedRegion;
      const matchStatus =
        statusFilter === "all" || item.status === statusFilter;
      return matchRegion && matchStatus;
    });
  }, [matrixData, selectedRegion, statusFilter]);

  return (
    <div className="status-card-static overflow-hidden">
      {/* Header & AWS Filters */}
      <div className="p-[22px] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2">
            All services
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            HTTP, response time and certificate from the latest check. Regions are labels, not probe locations.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Region Select */}
          <select
            aria-label="Filter by region"
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
          >
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>

          {/* Status Select */}
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
          >
            <option value="all">All Statuses</option>
            <option value="operational">Operational</option>
            <option value="degraded">Degraded</option>
            <option value="outage">Outages</option>
          </select>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="overflow-x-auto rounded-xl">
        <table className="w-full text-left text-xs ">
          <thead className="border-b border-[var(--border)] text-[var(--text-muted)] text-xs">
            <tr>
              <th className="py-3.5 px-2 first:pl-[22px] last:pr-[22px]">Service</th>
              <th className="py-3.5 px-2 first:pl-[22px] last:pr-[22px]">Region</th>
              <th className="py-3.5 px-2 first:pl-[22px] last:pr-[22px]">Status</th>
              <th className="py-3.5 px-2 first:pl-[22px] last:pr-[22px]">HTTP</th>
              <th className="py-3.5 px-2 first:pl-[22px] last:pr-[22px]">Latency</th>
              <th className="py-3.5 px-2 first:pl-[22px] last:pr-[22px]">SSL</th>
              <th className="py-3.5 px-2 first:pl-[22px] last:pr-[22px] text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {filteredData.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-sm text-[var(--text-muted)]">
                  No services match the selected regional and status filter.
                </td>
              </tr>
            ) : (
              filteredData.map((item) => {
                const cfg = COMPONENT_STATUS[item.status] || COMPONENT_STATUS.unknown;
                const isOp = item.status === "operational";

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {/* Service Name */}
                    <td className="py-3.5 px-2 first:pl-[22px] last:pr-[22px]">
                      <div className="flex items-center gap-2">
                        <span className={`status-dot ${cfg.dot}`} />
                        <div>
                          <Link
                            href={`/site/${item.id}`}
                            className="font-semibold text-sm hover:text-[var(--accent)] transition-colors block truncate max-w-[180px]"
                          >
                            {item.name}
                          </Link>
                          <span className="text-xs text-[var(--text-muted)] truncate block max-w-[180px]">
                            {item.url}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Region */}
                    <td className="py-3.5 px-2 first:pl-[22px] last:pr-[22px]">
                      <div className="flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                        <span className="text-[var(--text-muted)] truncate max-w-[140px]">
                          {item.regionLabel}
                        </span>
                      </div>
                    </td>

                    {/* Operational State */}
                    <td className="py-3.5 px-2 first:pl-[22px] last:pr-[22px]">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          isOp
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                            : item.status === "degraded"
                            ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                            : "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20"
                        }`}
                      >
                        {isOp ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : item.status === "degraded" ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )}
                        {item.statusText || cfg.label}
                      </span>
                    </td>

                    {/* HTTP Code */}
                    <td className="py-3.5 px-2 first:pl-[22px] last:pr-[22px]">
                      <span
                        className={`font-semibold ${
                          item.statusCode >= 200 && item.statusCode < 300
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-red-700 dark:text-red-400"
                        }`}
                      >
                        {item.statusCode || "No response"}
                      </span>
                    </td>

                    {/* Latency + Sparkline */}
                    <td className="py-3.5 px-2 first:pl-[22px] last:pr-[22px]">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[var(--accent)] min-w-[42px]">
                          {item.responseTime ? `${item.responseTime}ms` : "—"}
                        </span>
                        <LatencySparkline
                          data={item.latencyHistory}
                          status={item.status}
                          width={60}
                          height={18}
                        />
                      </div>
                    </td>

                    {/* SSL */}
                    <td className="py-3.5 px-2 first:pl-[22px] last:pr-[22px]">
                      <div className="flex items-center gap-1.5">
                        {item.ssl?.valid ? (
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <ShieldAlert className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                        )}
                        <span className="text-xs text-[var(--text-muted)] whitespace-nowrap">
                          {item.ssl?.isExpired
                            ? "Expired"
                            : item.ssl?.daysRemaining != null
                            ? `${item.ssl.daysRemaining}d valid`
                            : "Unknown"}
                        </span>
                      </div>
                    </td>

                    {/* Action */}
                    <td className="py-3.5 px-2 first:pl-[22px] last:pr-[22px] text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/site/${item.id}`}
                          className="status-btn-secondary"
                          title="Open Console"
                        >
                          Inspect
                        </Link>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-[var(--text-muted)]"
                          aria-label={`Visit ${item.name}`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
