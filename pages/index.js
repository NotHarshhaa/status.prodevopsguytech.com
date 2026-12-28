import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import StatusLayout from "../components/StatusLayout";
import ComponentStatusList from "../components/ComponentStatusList";
import StatusShowcase from "../components/StatusShowcase";
import SegmentedControl from "../components/SegmentedControl";
import { UptimeSummaryCards } from "../components/UptimeSection";
import SLAGauge from "../components/SLAGauge";
import UptimeHeatmap from "../components/UptimeHeatmap";
import IncidentList from "../components/IncidentList";
import IncidentBanner from "../components/IncidentBanner";
import MaintenanceBanner from "../components/MaintenanceBanner";
import AWSHealthMatrix from "../components/AWSHealthMatrix";
import GitHubIncidentTimeline from "../components/GitHubIncidentTimeline";
import PageToolbar, { PageLoader, PageSection } from "../components/PageToolbar";
import CommandPalette from "../components/CommandPalette";
import BadgeStudioModal from "../components/BadgeStudioModal";
import SLAExportModal from "../components/SLAExportModal";
import SubscribeModal from "../components/SubscribeModal";
import { fetchStatusData } from "../lib/utils/statusData";
import { getInitialStatusProps } from "../lib/initialStatus";
import { MAINTENANCE_WINDOWS } from "../lib/maintenance";
import { INCIDENTS } from "../lib/incidents";
import { getOverallStatus } from "../lib/statusTheme";
import { CheckCircle, AlertTriangle, XCircle } from "lucide-react";
import { useNotification } from "../components/Notification";

const VIEWS = [
  { value: "overview", label: "Overview" },
  { value: "table", label: "Health table" },
  { value: "incidents", label: "Incident log" },
  { value: "metrics", label: "Metrics" },
];

const HEADLINES = {
  operational: "All systems operational",
  degraded: "Some services need attention",
  outage: "Some services are down",
  maintenance: "Maintenance in progress",
};

export default function Home({ isDarkMode = false, onThemeToggle, initialData = null }) {
  const [sites, setSites] = useState(initialData?.sites || []);
  const [historical, setHistorical] = useState(initialData?.historical || null);
  const [metrics, setMetrics] = useState(initialData?.metrics || null);
  const [loading, setLoading] = useState(!initialData?.sites?.length);
  const [lastUpdated, setLastUpdated] = useState(
    initialData?.timestamp ? new Date(initialData.timestamp) : new Date()
  );
  const [refreshing, setRefreshing] = useState(false);
  const [source, setSource] = useState(null);
  const [fetchError, setFetchError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeView, setActiveView] = useState("overview");

  // Modern feature modals
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [badgeStudioOpen, setBadgeStudioOpen] = useState(false);
  const [slaExportOpen, setSLAExportOpen] = useState(false);
  const [subscribeOpen, setSubscribeOpen] = useState(false);

  const notification = useNotification();
  const sitesRef = useRef(initialData?.sites || []);

  const checkForStatusChanges = useCallback((oldSites, newSites) => {
    newSites.forEach((newSite) => {
      const oldSite = oldSites.find((s) => s.id === newSite.id);
      if (oldSite && oldSite.status !== newSite.status) {
        if (
          newSite.status === "operational" &&
          oldSite.status !== "operational"
        ) {
          notification.success(`${newSite.name} is now operational`, {
            icon: <CheckCircle className="h-5 w-5" />,
            duration: 8000,
          });
        } else if (newSite.status === "degraded") {
          notification.warning(
            `${newSite.name} is experiencing degraded performance`,
            {
              icon: <AlertTriangle className="h-5 w-5" />,
              duration: 10000,
            },
          );
        } else if (newSite.status === "outage") {
          notification.error(`${newSite.name} is currently down`, {
            icon: <XCircle className="h-5 w-5" />,
            duration: 0,
          });
        }
      }
    });
  }, [notification]);

  const fetchData = useCallback(async (forceRefresh = false) => {
    try {
      setFetchError(null);
      if (!sitesRef.current.length) setLoading(true);
      else setRefreshing(true);

      const data = await fetchStatusData({
        preferStatic: false,
        refresh: forceRefresh,
      });

      const previousSites = sitesRef.current;
      const newSites = data.sites || [];

      if (previousSites.length > 0 && newSites.length > 0) {
        checkForStatusChanges(previousSites, newSites);
      }

      sitesRef.current = newSites;
      setSites(newSites);
      setHistorical(data.historical || null);
      setMetrics(data.metrics);
      setSource(data.source);
      setLastUpdated(new Date(data.timestamp || Date.now()));
    } catch (error) {
      console.error("Failed to fetch status data:", error);
      setFetchError(
        "Unable to load latest status. Showing last known data if available.",
      );
      notification.error("Failed to refresh status data", { duration: 6000 });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [checkForStatusChanges, notification]);

  const fetchDataRef = useRef(fetchData);

  useEffect(() => {
    fetchDataRef.current = fetchData;
  });

  useEffect(() => {
    fetchDataRef.current();
  }, []);

  const overall = getOverallStatus(sites);

  // Filtered sites based on search and status tabs
  const filteredSites = useMemo(() => {
    let result = sites;

    if (statusFilter !== "all") {
      result = result.filter((s) => s.status === statusFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (s) =>
          s.name?.toLowerCase().includes(q) ||
          s.description?.toLowerCase().includes(q) ||
          s.id?.toLowerCase().includes(q),
      );
    }

    return result;
  }, [sites, statusFilter, searchQuery]);

  const counts = useMemo(() => {
    const total = sites.length;
    const operational = sites.filter((s) => s.status === "operational").length;
    const degraded = sites.filter((s) => s.status === "degraded").length;
    const outage = sites.filter((s) => s.status === "outage").length;
    return { total, operational, degraded, outage };
  }, [sites]);

  return (
    <>
      {/* Command Palette Modal */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        sites={sites}
        onRefresh={() => fetchData(true)}
        onThemeToggle={onThemeToggle}
        isDarkMode={isDarkMode}
        onOpenBadgeStudio={() => setBadgeStudioOpen(true)}
        onOpenSLAExport={() => setSLAExportOpen(true)}
        onOpenSubscribe={() => setSubscribeOpen(true)}
      />

      {/* Badge Studio Modal */}
      <BadgeStudioModal
        isOpen={badgeStudioOpen}
        onClose={() => setBadgeStudioOpen(false)}
        sites={sites}
      />

      {/* SLA Export Modal */}
      <SLAExportModal
        isOpen={slaExportOpen}
        onClose={() => setSLAExportOpen(false)}
        sites={sites}
        historical={historical}
      />

      {/* Notification Webhook Subscription Modal */}
      <SubscribeModal
        isOpen={subscribeOpen}
        onClose={() => setSubscribeOpen(false)}
      />

      <StatusLayout
        isDarkMode={isDarkMode}
        onThemeToggle={onThemeToggle}
        overallStatus={metrics?.status || overall}
        title="ProDevOpsGuy Status — Systems & Cloud Health"
        description="Real-time availability and 90-day SLA performance across ProDevOpsGuy Tech platforms."
        heroTitle={sites.length ? HEADLINES[overall] : "Service status"}
        heroDescription={
          sites.length
            ? `${counts.operational}\u00a0of\u00a0${counts.total} services are healthy.`
            : "Checking every service."
        }
        heroAside="Every ProDevOpsGuy site, checked for uptime, response time and certificate health."
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onOpenBadgeStudio={() => setBadgeStudioOpen(true)}
        onOpenSLAExport={() => setSLAExportOpen(true)}
      >
        <div className="status-container-wide on-page space-y-6">
          {/* Active Outage Banner */}
          <IncidentBanner sites={sites} />

          {/* Scheduled & Active Maintenance Banner */}
          <MaintenanceBanner maintenanceList={MAINTENANCE_WINDOWS} />

          {loading ? (
            <PageLoader message="Checking all services" />
          ) : (
            <>
              {fetchError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-amber-100 dark:bg-amber-950 px-5 py-4 text-sm text-amber-900 dark:text-amber-200"
                >
                  {fetchError}
                </div>
              )}

              <StatusShowcase
                sites={sites}
                historical={historical}
                onSubscribe={() => setSubscribeOpen(true)}
              />

              <div className="space-y-5 pt-4">
                <SegmentedControl
                  label="View"
                  options={VIEWS}
                  value={activeView}
                  onChange={setActiveView}
                />

                {(activeView === "overview" || activeView === "table") && (
                  <PageToolbar
                    lastUpdated={lastUpdated}
                    isRefreshing={refreshing}
                    onRefresh={fetchData}
                    source={source}
                    search={activeView === "overview" ? searchQuery : undefined}
                    onSearchChange={activeView === "overview" ? setSearchQuery : undefined}
                    onOpenBadgeStudio={() => setBadgeStudioOpen(true)}
                    onOpenSLAExport={() => setSLAExportOpen(true)}
                  />
                )}

                {activeView === "overview" && (
                  <SegmentedControl
                    label="Filter by status"
                    options={[
                      { value: "all", label: "All", count: counts.total },
                      { value: "operational", label: "Operational", count: counts.operational },
                      { value: "degraded", label: "Degraded", count: counts.degraded },
                      { value: "outage", label: "Outages", count: counts.outage },
                    ]}
                    value={statusFilter}
                    onChange={setStatusFilter}
                  />
                )}
              </div>

              {activeView === "overview" && (
                <>
                  <div id="components" className="scroll-mt-20">
                    <ComponentStatusList sites={filteredSites} historical={historical} />
                  </div>
                  <PageSection title="Recent incidents" count={INCIDENTS.length}>
                    <IncidentList limit={3} showViewAll />
                  </PageSection>
                </>
              )}

              {activeView === "table" && <AWSHealthMatrix sites={sites} />}

              {activeView === "incidents" && (
                <GitHubIncidentTimeline incidents={INCIDENTS} daysToShow={14} />
              )}

              {activeView === "metrics" && (
                <>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <SLAGauge sites={sites} />
                    <div className="lg:col-span-2">
                      <UptimeSummaryCards sites={sites} historical={historical} />
                    </div>
                  </div>
                  <PageSection title="Availability, day by day">
                    <UptimeHeatmap
                      sites={sites}
                      historical={historical}
                      isDarkMode={isDarkMode}
                    />
                  </PageSection>
                </>
              )}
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
