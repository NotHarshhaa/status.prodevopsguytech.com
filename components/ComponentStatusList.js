import { useState, useMemo } from "react";
import Link from "next/link";
import { ChevronDown, ExternalLink } from "lucide-react";
import SiteIcon from "./SiteIcon";
import LatencySparkline from "./LatencySparkline";
import { PageSection } from "./PageToolbar";
import {
  COMPONENT_STATUS,
  groupSites,
  generateUptimeHistory,
  getUptimePercent,
  formatUptime,
  describeDay,
} from "../lib/statusTheme";
import { estimateTiming } from "../lib/utils/telemetry";

const DAY_COLORS = {
  operational: "bg-emerald-500",
  degraded: "bg-amber-500",
  outage: "bg-red-500",
  maintenance: "bg-blue-500",
  default: "bg-[var(--no-data)]",
};

const SEVERITY = { outage: 0, degraded: 1, maintenance: 2 };

export default function ComponentStatusList({ sites = [], historical = null }) {
  if (!sites.length) {
    return (
      <div className="status-card-static p-10 text-center text-sm text-[var(--text-muted)]">
        No services match this filter.
      </div>
    );
  }

  const groups = groupSites(sites).map((group) => ({
    ...group,
    // Services with problems come first
    sites: [...group.sites].sort(
      (a, b) => (SEVERITY[a.status] ?? 3) - (SEVERITY[b.status] ?? 3),
    ),
  }));

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <PageSection key={group.id} title={group.name} count={group.sites.length}>
          <ServiceGroup sites={group.sites} historical={historical} />
        </PageSection>
      ))}
    </div>
  );
}

/** Cards fill rows of three; a group that would leave one card alone becomes a list */
function ServiceGroup({ sites, historical }) {
  const remainder = sites.length % 3;

  if (remainder === 1) {
    return (
      <div className={`status-card-static grid grid-cols-1 gap-x-11 px-[22px] sm:px-6 ${sites.length > 1 ? "lg:grid-cols-2" : ""}`}>
        {sites.map((site) => (
          <Service key={site.id} site={site} historical={historical} variant="row" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-6">
      {sites.map((site, i) => (
        <Service
          key={site.id}
          site={site}
          historical={historical}
          className={remainder === 2 && i < 2 ? "lg:col-span-3" : "lg:col-span-2"}
        />
      ))}
    </div>
  );
}

function Service({ site, historical, variant = "card", className = "" }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const cfg = COMPONENT_STATUS[site.status] || COMPONENT_STATUS.unknown;
  const history = useMemo(
    () => generateUptimeHistory(site.id, site.status, 90, historical?.daily?.[site.id]),
    [site.id, site.status, historical],
  );
  const uptime = getUptimePercent(history);

  const latency = (
    <span className={`whitespace-nowrap font-semibold tabular-nums ${cfg.text}`}>
      {site.responseTime != null ? `${site.responseTime} ms` : cfg.label}
    </span>
  );
  const name = (
    <h3 className="font-semibold tracking-[-0.02em]">
      <Link href={`/site/${site.id}`} className="hover:text-[var(--accent)]">
        {site.name}
      </Link>
    </h3>
  );
  const meta = (
    <p className="flex items-center gap-2 whitespace-nowrap text-xs text-[var(--text-muted)]">
      <span className={`h-2 w-2 shrink-0 rounded-full ${cfg.dot}`} />
      <span>
        {site.statusText || cfg.label} · {uptime == null ? "No data" : `${formatUptime(uptime)} uptime`}
      </span>
    </p>
  );
  const actions = (
    <div className="-ml-2 flex shrink-0 items-center gap-1">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="icon-btn h-8 w-8"
        aria-expanded={isExpanded}
        aria-label={`${isExpanded ? "Hide" : "Show"} diagnostics for ${site.name}`}
        title={isExpanded ? "Hide diagnostics" : "Show diagnostics"}
      >
        <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
      </button>
      <Link href={`/site/${site.id}`} className="status-btn-secondary" aria-label={`Details for ${site.name}`}>
        Details
      </Link>
    </div>
  );

  if (variant === "row") {
    return (
      <article id={`site-${site.id}`} className="service-row flex min-w-0 gap-4 py-6">
        <SiteIcon site={site} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 text-base">
              {name}
              <p className="text-sm text-[var(--text-muted)]">{site.description}</p>
            </div>
            <div className="text-base">{latency}</div>
          </div>
          <UptimeBars history={history} className="mt-4" />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            {meta}
            {actions}
          </div>
          {isExpanded && <Diagnostics site={site} />}
        </div>
      </article>
    );
  }

  return (
    <article id={`site-${site.id}`} className={`status-card-static min-w-0 p-[22px] ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <SiteIcon site={site} />
        <div className={`leading-none tracking-[-0.03em] ${site.responseTime != null ? "text-[32px]" : "text-xl"}`}>
          {latency}
        </div>
      </div>
      <div className="mt-5 text-[21px] leading-tight">{name}</div>
      <p className="mt-1.5 line-clamp-2 text-sm text-[var(--text-muted)] sm:min-h-[42px]">
        {site.description}
      </p>
      <UptimeBars history={history} className="mt-5" />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        {meta}
        {actions}
      </div>
      {isExpanded && <Diagnostics site={site} />}
    </article>
  );
}

function UptimeBars({ history, className = "" }) {
  return (
    <div className={className}>
      <div className="flex h-7 gap-px">
        {history.map((day) => (
          <div
            key={day.dateKey}
            className={`min-w-0 flex-1 rounded-[1.5px] hover:opacity-60 ${DAY_COLORS[day.status] || DAY_COLORS.default}`}
            title={describeDay(day)}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[12px] text-[var(--text-muted)]">
        <span>90 days ago</span>
        <span>Today</span>
      </div>
    </div>
  );
}

function Diagnostics({ site }) {
  const timing = site.timing || estimateTiming(site.responseTime);
  const phase = (ms) => (ms != null ? `${ms} ms` : "—");
  const ssl = site.ssl;

  const groups = [
    {
      title: "Response (phases are estimates)",
      rows: [
        ["DNS lookup", phase(timing?.dns)],
        ["TCP connect", phase(timing?.tcp)],
        ["TLS handshake", phase(timing?.tls)],
        ["First byte", phase(timing?.ttfb)],
      ],
    },
    {
      title: "TLS certificate",
      rows: [
        ["Issuer", ssl?.issuer || "Unknown"],
        ["Domain", ssl?.subject || site.url.replace(/^https?:\/\//, "")],
        ["Expires", ssl?.validTo ? ssl.validTo.slice(0, 10) : "Unknown"],
        ["Days left", ssl?.isExpired ? "Expired" : ssl?.daysRemaining ?? "Unknown"],
      ],
    },
    {
      title: "Last check",
      rows: [
        ["HTTP", site.statusCode || "No response"],
        ["Path", site.workingEndpoint || "/"],
      ],
    },
  ];

  return (
    <div className="mt-5 space-y-5 border-t border-[var(--border)] pt-5 text-xs">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="mb-1.5 font-semibold">{group.title}</p>
          <dl className="space-y-1">
            {group.rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-[var(--text-muted)]">{label}</dt>
                <dd className="truncate tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
      <div className="flex items-center justify-between gap-3">
        <LatencySparkline data={site.latencyHistory} status={site.status} width={110} height={24} />
        <a href={site.url} target="_blank" rel="noopener noreferrer" className="status-link inline-flex items-center gap-1">
          Visit site
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
