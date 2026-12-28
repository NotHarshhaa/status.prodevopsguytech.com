import { useState, useMemo, useEffect } from "react";
import axios from "axios";
import StatusLayout from "../components/StatusLayout";
import IncidentList, { IncidentStats } from "../components/IncidentList";
import PageToolbar, { PageSection } from "../components/PageToolbar";
import CommandPalette from "../components/CommandPalette";
import BadgeStudioModal from "../components/BadgeStudioModal";
import SLAExportModal from "../components/SLAExportModal";
import MaintenanceBanner from "../components/MaintenanceBanner";
import SegmentedControl from "../components/SegmentedControl";
import { INCIDENTS } from "../lib/incidents";
import { getInitialStatusProps } from "../lib/initialStatus";
import { getOverallStatus } from "../lib/statusTheme";
import { MAINTENANCE_WINDOWS, downloadICS, getMaintenanceStatus } from "../lib/maintenance";
import { Clock, Download } from "lucide-react";

export default function IncidentsPage({ isDarkMode = false, onThemeToggle, initialData = null }) {
  const [activeTab, setActiveTab] = useState("incidents"); // 'incidents' | 'maintenance'
  const sites = initialData?.sites || [];
  const historical = initialData?.historical || null;
  const [search, setSearch] = useState("");
  const [incidentsList, setIncidentsList] = useState(INCIDENTS);
  const [maintenanceList, setMaintenanceList] = useState(MAINTENANCE_WINDOWS);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [badgeStudioOpen, setBadgeStudioOpen] = useState(false);
  const [slaExportOpen, setSLAExportOpen] = useState(false);

  // Load dynamic incidents from API
  useEffect(() => {
    async function loadIncidents() {
      try {
        const res = await axios.get("/api/incidents");
        if (res.data?.incidents) setIncidentsList(res.data.incidents);
        if (res.data?.maintenance) setMaintenanceList(res.data.maintenance);
      } catch (e) {
        // Fallback already set
      }
    }
    loadIncidents();
  }, []);

  const filteredIncidents = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return incidentsList;
    return incidentsList.filter(
      (inc) =>
        inc.title.toLowerCase().includes(q) ||
        inc.id.toLowerCase().includes(q) ||
        inc.affectedSites.some((s) => s.toLowerCase().includes(q))
    );
  }, [search, incidentsList]);

  const active = filteredIncidents.filter((i) => i.status !== "resolved");
  const activeCount = incidentsList.filter((i) => i.status !== "resolved").length;
  const resolved = filteredIncidents.filter((i) => i.status === "resolved");

  const filteredMaintenance = useMemo(() => {
    const q = search.toLowerCase().trim();
    const windows = maintenanceList.map((m) => ({
      ...m,
      status: getMaintenanceStatus(m),
    }));
    if (!q) return windows;
    return windows.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.affectedServices.some((s) => s.toLowerCase().includes(q))
    );
  }, [search, maintenanceList]);

  return (
    <>
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        sites={sites}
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
        title="Incidents & Maintenance — ProDevOpsGuy Status"
        description="Incident history, maintenance windows, and postmortems for ProDevOpsGuy Tech services."
        overallStatus={getOverallStatus(sites)}
        heroTitle={
          activeCount
            ? `${activeCount} active incident${activeCount > 1 ? "s" : ""}`
            : "No active incidents"
        }
        heroDescription={
          activeCount
            ? "We are working on it."
            : "Everything is resolved."
        }
        heroAside="Past incidents with their timelines, and planned maintenance."
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onOpenBadgeStudio={() => setBadgeStudioOpen(true)}
        onOpenSLAExport={() => setSLAExportOpen(true)}
      >
        <div className="status-container-wide on-page space-y-6">
          <PageToolbar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search incidents"
            onOpenBadgeStudio={() => setBadgeStudioOpen(true)}
            onOpenSLAExport={() => setSLAExportOpen(true)}
          />

          <SegmentedControl
            label="Show"
            options={[
              { value: "incidents", label: "Incidents", count: incidentsList.length },
              { value: "maintenance", label: "Maintenance", count: maintenanceList.length },
            ]}
            value={activeTab}
            onChange={setActiveTab}
          />

          {activeTab === "incidents" ? (
            <>
              <IncidentStats incidents={incidentsList} />

              {active.length > 0 && (
                <PageSection title="Active" count={active.length}>
                  <IncidentList incidents={active} />
                </PageSection>
              )}

              <PageSection
                title="Resolved"
                count={resolved.length}
              >
                {resolved.length === 0 ? (
                  <div className="status-card-static p-8 text-center text-sm text-[var(--text-muted)]">
                    {search
                      ? "No incidents match your search query."
                      : "No past incidents recorded in the telemetry window."}
                  </div>
                ) : (
                  <IncidentList incidents={resolved} />
                )}
              </PageSection>
            </>
          ) : (
            <div className="space-y-6">
              <MaintenanceBanner maintenanceList={filteredMaintenance} />

              <PageSection
                title="Maintenance"
                count={filteredMaintenance.length}
              >
                <div className="space-y-4">
                  {filteredMaintenance.length === 0 && (
                    <div className="status-card-static p-8 text-center text-sm text-[var(--text-muted)]">
                      {search
                        ? "No maintenance windows match your search."
                        : "No maintenance windows recorded."}
                    </div>
                  )}
                  {filteredMaintenance.map((m) => (
                    <div
                      key={m.id}
                      className="status-card-static p-[22px]"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`status-badge capitalize ${
                              m.status === "in_progress"
                                ? "bg-blue-600 text-white"
                                : m.status === "scheduled"
                                ? "bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30"
                                : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                            }`}
                          >
                            {m.status.replace("_", " ")}
                          </span>
                          <span className="text-xs text-[var(--text-muted)]">
                            ID: {m.id}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => downloadICS(m)}
                          className="status-btn-secondary self-start sm:self-auto"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Add to calendar</span>
                        </button>
                      </div>

                      <h3 className="text-base font-semibold text-[var(--text)] mb-1">
                        {m.title}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] leading-relaxed mb-3">
                        {m.summary}
                      </p>

                      <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
                        <div className="flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-blue-400" />
                          <span>
                            {new Date(m.scheduledStart).toUTCString().slice(0, 22)} UTC
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span>Impact:</span>
                          <span className="font-semibold text-[var(--text)] capitalize">
                            {m.impact}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </PageSection>
            </div>
          )}
        </div>
      </StatusLayout>
    </>
  );
}

export async function getStaticProps() {
  return getInitialStatusProps();
}
