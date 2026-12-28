import Link from "next/link";
import { getAverageUptime, formatUptime, COMPONENT_STATUS } from "../lib/statusTheme";
import { getSiteVisual } from "../lib/siteVisuals";

const CHIP_CLASS = {
  operational: "chip-operational",
  degraded: "chip-degraded",
  outage: "chip-outage",
  maintenance: "chip-maintenance",
};

/** Black feature card: headline numbers on the left, one chip per service on the right */
export default function StatusShowcase({ sites = [], historical = null, onSubscribe }) {
  if (!sites.length) return null;

  const latencies = sites.map((s) => s.responseTime).filter((v) => v != null);
  const avgLatency = latencies.length
    ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
    : null;
  const validCerts = sites.filter((s) => s.ssl?.valid).length;
  const issues = sites.filter((s) => s.status !== "operational").length;

  return (
    <section className="showcase" aria-label="System summary">
      <div className="min-w-0">
        <p className="flex flex-wrap items-baseline gap-x-3 text-[#98989d]">
          <span className={`text-[52px] sm:text-[60px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${issues ? "text-[#ffb340]" : "text-[#7ad93f]"}`}>
            {formatUptime(getAverageUptime(sites, historical))}
          </span>
          <span className="text-xl sm:text-2xl tracking-[-0.02em]">90-day uptime</span>
        </p>
        <h2 className="mt-4 text-[28px] sm:text-[36px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#f5f5f7]">
          {avgLatency != null ? `${avgLatency} ms average response` : "No response times yet"}
        </h2>
        <p className="mt-2.5 max-w-md text-base text-[#a1a1a6]">
          {validCerts} of {sites.length} TLS certificates are valid. Select a chip to see that service.
        </p>
        <button type="button" onClick={onSubscribe} className="showcase-button mt-7">
          Get alerts
        </button>
      </div>

      <div className="tray">
        {sites.map((site) => {
          const { icon: Icon, short } = getSiteVisual(site);
          const label = COMPONENT_STATUS[site.status]?.label || COMPONENT_STATUS.unknown.label;
          return (
            <Link
              key={site.id}
              href={`/site/${site.id}`}
              className="tray-slot"
              title={`${site.name}: ${label}`}
              aria-label={`${site.name}: ${label}`}
            >
              <span className={`chip ${CHIP_CLASS[site.status] || "chip-unknown"}`}>
                <Icon className="h-5 w-5" strokeWidth={2} />
              </span>
              <span className="max-w-full truncate text-[12px] font-medium text-[#d1d1d6]">{short}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
