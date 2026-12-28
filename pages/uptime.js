import { useState, useEffect, useCallback, useRef } from "react";
import StatusLayout from "../components/StatusLayout";
import UptimeSection, { UptimeSummaryCards } from "../components/UptimeSection";
import SLAGauge from "../components/SLAGauge";
import UptimeHeatmap from "../components/UptimeHeatmap";
import PageToolbar, { PageLoader, PageSection } from "../components/PageToolbar";
import CommandPalette from "../components/CommandPalette";
import BadgeStudioModal from "../components/BadgeStudioModal";
import SLAExportModal from "../components/SLAExportModal";
import { fetchStatusData } from "../lib/utils/statusData";
import { getInitialStatusProps } from "../lib/initialStatus";
import { getOverallStatus, getAverageUptime, formatUptime } from "../lib/statusTheme";

export default function UptimePage({ isDarkMode = false, onThemeToggle, initialData = null }) {
  const [sites, setSites] = useState(initialData?.sites || []);
  const [historical, setHistorical] = useState(initialData?.historical || null);
  const [loading, setLoading] = useState(!initialData?.sites?.length);
  const [lastUpdated, setLastUpdated] = useState(
    initialData?.timestamp ? new Date(initialData.timestamp) : null
  );
  const [refreshing, setRefreshing] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [badgeStudioOpen, setBadgeStudioOpen] = useState(false);
  const [slaExportOpen, setSLAExportOpen] = useState(false);

  const hasData = useRef(Boolean(initialData?.sites?.length));

  const loadData = useCallback(async (forceRefresh = false) => {
    try {
      if (hasData.current) setRefreshing(true);
      else setLoading(true);

      const data = await fetchStatusData({
        preferStatic: false,
        refresh: forceRefresh,
      });

      setSites(data.sites || []);
      hasData.current = Boolean(data.sites?.length);
      setHistorical(data.historical || null);
      setLastUpdated(new Date(data.timestamp || Date.now()));
    } catch (err) {
      console.error("Failed to load uptime data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const overall = getOverallStatus(sites);
  const averageUptime = getAverageUptime(sites, historical);

  return (
    <>
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        sites={sites}
        onRefresh={() => loadData(true)}
        onThemeToggle={onThemeToggle}
        isDarkMode={isDarkMode}
        onOpenBadgeStudio={() => setBadgeStudioOpen(true)}
        onOpenSLAExport={() => setSLAExportOpen(true)}
      />

      <BadgeStudioModal
        isOpen={badgeStudioOpen}
        onClose={() => setBadgeStudioOpen(false)}
        sites={sites}
      />

      <SLAExportModal
        isOpen={slaExportOpen}
        onClose={() => setSLAExportOpen(false)}
        sites={sites}
        historical={historical}
      />

      <StatusLayout
        isDarkMode={isDarkMode}
        onThemeToggle={onThemeToggle}
        overallStatus={overall}
        title="Uptime & SLA — ProDevOpsGuy Status"
        description="90-day uptime history and SLA metrics for all ProDevOpsGuy Tech services."
        heroTitle="Uptime"
        heroDescription={
          averageUptime == null
            ? "Nothing recorded yet."
            : `${formatUptime(averageUptime)} over the last 90 days.`
        }
        heroAside="Based on recorded checks only. Days without a check are shown as no data."
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onOpenBadgeStudio={() => setBadgeStudioOpen(true)}
        onOpenSLAExport={() => setSLAExportOpen(true)}
      >
        <div className="status-container-wide on-page space-y-6">
          {loading ? (
            <PageLoader message="Loading uptime" />
          ) : (
            <>
              <PageToolbar
                lastUpdated={lastUpdated}
                isRefreshing={refreshing}
                onRefresh={loadData}
                onOpenBadgeStudio={() => setBadgeStudioOpen(true)}
                onOpenSLAExport={() => setSLAExportOpen(true)}
              />

              {/* SLA Gauge and Summary Metrics */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <SLAGauge sites={sites} />
                <div className="lg:col-span-2">
                  <UptimeSummaryCards sites={sites} historical={historical} />
                </div>
              </div>

              {/* 90-Day Contribution Style Heatmap */}
              <PageSection
                title="Day by day"
              >
                <UptimeHeatmap
                  sites={sites}
                  historical={historical}
                  isDarkMode={isDarkMode}
                />
              </PageSection>

              {/* Individual Service 90-day breakdown */}
              <PageSection
                title="By service"
                count={sites.length}
              >
                <UptimeSection
                  sites={sites}
                  historical={historical}
                  days={90}
                />
              </PageSection>
            </>
          )}
        </div>
      </StatusLayout>
    </>
  );
}

export async function getStaticProps() {
  return getInitialStatusProps();
}
