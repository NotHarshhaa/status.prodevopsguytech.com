import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import axios from "axios";
import { ChevronLeft } from "lucide-react";
import StatusLayout, { PageHeadline } from "../../components/StatusLayout";
import UptimeSection from "../../components/UptimeSection";
import RealTimeStatusChart from "../../components/RealTimeStatusChart";
import HistoricalChart from "../../components/HistoricalChart";
import TerminalPanel, { buildSiteTerminalLines } from "../../components/TerminalPanel";
import SiteIcon from "../../components/SiteIcon";
import CommandPalette from "../../components/CommandPalette";
import BadgeStudioModal from "../../components/BadgeStudioModal";
import SLAExportModal from "../../components/SLAExportModal";
import {
  COMPONENT_STATUS,
  getSiteUptime,
  formatUptime,
  formatRelativeTime,
} from "../../lib/statusTheme";
import { PageLoader, PageSection } from "../../components/PageToolbar";
import { getInitialStatusProps } from "../../lib/initialStatus";
import sitesConfig from "../../lib/sitesConfig";

// Number colour on the black card
const SHOWCASE_TEXT = {
  operational: "text-[#7ad93f]",
  degraded: "text-[#ffb340]",
  outage: "text-[#ff6961]",
};

export default function SiteDetail({ isDarkMode = false, onThemeToggle, initialData = null }) {
  const router = useRouter();
  const { id } = router.query;
  const [site, setSite] = useState(null);
  const allSites = initialData?.sites || [];
  const [siteHistory, setSiteHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [badgeCopied, setBadgeCopied] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [badgeStudioOpen, setBadgeStudioOpen] = useState(false);
  const [slaExportOpen, setSLAExportOpen] = useState(false);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    // The loader only shows until the first result; polling updates in place
    const fetchSite = async () => {
      try {
        const res = await axios.get(
          `/api/status?siteId=${encodeURIComponent(id)}`,
        );
        if (cancelled) return;
        setSite(res.data.site);
        setSiteHistory(res.data.history || null);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setError("Failed to load service status.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchSite();
    const interval = setInterval(fetchSite, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [id]);

  // Prefer the history that came with the live check
  const historical = useMemo(
    () =>
      siteHistory?.daily && site
        ? { daily: { [site.id]: siteHistory.daily } }
        : initialData?.historical || null,
    [siteHistory, site, initialData],
  );
  const uptime90 = formatUptime(site ? getSiteUptime(site, historical) : null);

  const terminalLines = useMemo(
    () => buildSiteTerminalLines(site, uptime90),
    [site, uptime90],
  );

  const copyBadge = async () => {
    const base = "https://status.prodevopsguytech.com";
    try {
      await navigator.clipboard.writeText(
        `[![Status](${base}/api/badge/${site.id}.svg)](${base}/site/${site.id})`,
      );
      setBadgeCopied(true);
      setTimeout(() => setBadgeCopied(false), 2500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const statusCfg = site
    ? COMPONENT_STATUS[site.status] || COMPONENT_STATUS.unknown
    : null;

  return (
    <>
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        sites={allSites}
        onThemeToggle={onThemeToggle}
        isDarkMode={isDarkMode}
        onOpenBadgeStudio={() => setBadgeStudioOpen(true)}
        onOpenSLAExport={() => setSLAExportOpen(true)}
      />

      <BadgeStudioModal
        isOpen={badgeStudioOpen}
        onClose={() => setBadgeStudioOpen(false)}
        sites={allSites}
      />

      <SLAExportModal
        isOpen={slaExportOpen}
        onClose={() => setSLAExportOpen(false)}
        historical={initialData?.historical}
        sites={allSites}
      />

      <StatusLayout
        isDarkMode={isDarkMode}
        onThemeToggle={onThemeToggle}
        overallStatus={site?.status || "operational"}
        title={
          site
            ? `${site.name} — ProDevOpsGuy Status`
            : "Service Status — ProDevOpsGuy"
        }
        description={
          site
            ? `Status and uptime for ${site.name}`
            : "Loading service status"
        }
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onOpenBadgeStudio={() => setBadgeStudioOpen(true)}
        onOpenSLAExport={() => setSLAExportOpen(true)}
      >
        <div className="status-container-wide pt-5">
          <Link href="/" className="status-link inline-flex items-center gap-0.5 text-sm">
            <ChevronLeft className="h-4 w-4" />
            All services
          </Link>
        </div>

        {loading ? (
          <PageLoader message="Checking this service" />
        ) : !site ? (
          <div className="status-container-wide pt-8">
            <p role="alert" className="status-card-static p-10 text-center text-sm text-[var(--text-muted)]">
              {error || "This service has no status yet."}
            </p>
          </div>
        ) : (
          <>
            <PageHeadline
              title={site.name}
              description={`${site.statusText || statusCfg.label}.`}
              aside={site.description}
            />

            <div className="status-container-wide on-page space-y-6">
              <section className="showcase" aria-label="Latest check">
                <div className="min-w-0">
                  <SiteIcon site={site} />
                  <p className={`mt-6 text-[52px] font-semibold leading-none tracking-[-0.03em] tabular-nums sm:text-[60px] ${SHOWCASE_TEXT[site.status] || "text-[#f5f5f7]"}`}>
                    {site.responseTime != null ? `${site.responseTime} ms` : "No response"}
                  </p>
                  <p className="mt-3 text-base text-[#a1a1a6]" suppressHydrationWarning>
                    {site.lastChecked
                      ? `Checked ${formatRelativeTime(site.lastChecked)}`
                      : "Not checked yet"}
                    , refreshed every 30 seconds.
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <a href={site.url} target="_blank" rel="noopener noreferrer" className="showcase-button">
                      Visit site
                    </a>
                    <button
                      type="button"
                      onClick={copyBadge}
                      className="text-sm font-medium text-[#64b5ff] hover:underline"
                      title="Copy Markdown for a GitHub README"
                    >
                      {badgeCopied ? "Badge copied" : "Copy status badge"}
                    </button>
                  </div>
                </div>

                <dl className="tray !grid-cols-2">
                  {[
                    ["90-day uptime", uptime90],
                    ["HTTP status", site.statusCode || "—"],
                    [
                      "Certificate",
                      site.ssl?.isExpired
                        ? "Expired"
                        : site.ssl?.daysRemaining != null
                          ? `${site.ssl.daysRemaining} days`
                          : "Unknown",
                    ],
                    ["Checked path", site.workingEndpoint || "/"],
                  ].map(([label, value]) => (
                    <div key={label} className="tray-slot !items-start !gap-1 !p-4">
                      <dt className="text-xs text-[#a1a1a6]">{label}</dt>
                      <dd className="max-w-full truncate text-[24px] font-semibold tracking-[-0.02em] tabular-nums">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              <PageSection title="Uptime">
                <UptimeSection sites={[site]} historical={historical} days={90} />
              </PageSection>

              <PageSection title="Performance">
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="status-card-static min-w-0 p-[22px]">
                    <h3 className="mb-4 text-base font-semibold">Response time</h3>
                    <RealTimeStatusChart
                      site={site}
                      history={siteHistory}
                      siteName={site.name}
                      timeRange="24h"
                      embedded
                    />
                  </div>
                  <div className="status-card-static min-w-0 p-[22px]">
                    <h3 className="mb-4 text-base font-semibold">Trends</h3>
                    <HistoricalChart
                      siteHistory={siteHistory || {}}
                      siteId={String(id)}
                      siteName={site.name}
                      embedded
                    />
                  </div>
                </div>
              </PageSection>

              <PageSection title="Diagnostics">
                <TerminalPanel
                  key={site.id}
                  title={`${site.id}-diagnostics.sh`}
                  lines={terminalLines}
                />
              </PageSection>
            </div>
          </>
        )}
    </StatusLayout>
    </>
  );
}

export async function getStaticPaths() {
  return {
    paths: sitesConfig.map(({ id }) => ({ params: { id } })),
    fallback: false,
  };
}

export async function getStaticProps() {
  return getInitialStatusProps();
}
