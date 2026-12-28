import { Search } from "lucide-react";
import { formatRelativeTime } from "../lib/statusTheme";
import ModernLoader from "./ModernLoader";
import LiveAutoRefresh from "./LiveAutoRefresh";

export default function PageToolbar({
  lastUpdated,
  isRefreshing,
  onRefresh,
  source,
  search,
  onSearchChange,
  searchPlaceholder = "Search services",
  onOpenBadgeStudio,
  onOpenSLAExport,
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
        {onSearchChange && (
          <label className="relative block w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input
              type="search"
              value={search || ""}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="status-input rounded-full py-2 pl-10 pr-4"
            />
          </label>
        )}
        {lastUpdated && (
          <span suppressHydrationWarning>
            Updated {formatRelativeTime(lastUpdated)}
            {source && (source === "static" ? " · Saved check" : " · Live check")}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {onOpenBadgeStudio && (
          <button type="button" onClick={onOpenBadgeStudio} className="status-btn-secondary">
            Badges
          </button>
        )}
        {onOpenSLAExport && (
          <button type="button" onClick={onOpenSLAExport} className="status-btn-secondary">
            SLA report
          </button>
        )}
        {onRefresh && (
          <LiveAutoRefresh
            onRefresh={onRefresh}
            isRefreshing={isRefreshing}
            defaultInterval={60}
          />
        )}
      </div>
    </div>
  );
}

export function PageLoader({ message = "Loading status" }) {
  return (
    <div className="status-container-wide py-12">
      <ModernLoader message={message} />
    </div>
  );
}

/** Section heading with an optional item count or action on the right */
export function PageSection({ title, description, children, id, count, action }) {
  return (
    <section id={id} className="scroll-mt-20 pt-6">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="section-title">{title}</h2>
          {description && (
            <p className="mt-1 text-sm text-[var(--text-muted)]">{description}</p>
          )}
        </div>
        {action}
        {count != null && (
          <span className="shrink-0 text-base tabular-nums text-[var(--text-muted)]">{count}</span>
        )}
      </div>
      {children}
    </section>
  );
}
