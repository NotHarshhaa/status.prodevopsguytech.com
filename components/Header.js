import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Menu, X, Search } from "lucide-react";
import ThemeSwitcher from "./ThemeSwitcher";
import SubscribeModal from "./SubscribeModal";
import { COMPONENT_STATUS } from "../lib/statusTheme";

const NAV = [
  { href: "/", label: "Status" },
  { href: "/incidents", label: "Incidents" },
  { href: "/uptime", label: "Uptime" },
];

export default function Header({
  isDarkMode,
  onThemeToggle,
  overallStatus,
  onOpenCommandPalette,
  onOpenBadgeStudio,
  onOpenSLAExport,
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [subscribeOpen, setSubscribeOpen] = useState(false);

  // Global keyboard shortcut for Command Palette
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenCommandPalette?.();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onOpenCommandPalette]);

  const status = COMPONENT_STATUS[overallStatus] || COMPONENT_STATUS.unknown;

  const isCurrent = (href) =>
    href === "/"
      ? router.pathname === "/" || router.pathname.startsWith("/site/")
      : router.pathname === href;

  const menuAction = (action) => () => {
    setMenuOpen(false);
    action?.();
  };

  return (
    <>
      <SubscribeModal
        isOpen={subscribeOpen}
        onClose={() => setSubscribeOpen(false)}
      />

      <header className="status-header-bar sticky top-0 z-40">
        <div className="status-container-wide">
          <div className="grid h-14 grid-cols-[1fr_auto] items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
            <Link href="/" className="flex min-w-0 items-center gap-2.5 text-[19px] font-semibold tracking-[-0.02em]">
              <span className="truncate">
                ProDevOpsGuy<span className="hidden sm:inline"> Status</span>
              </span>
              <span className={`h-2 w-2 shrink-0 rounded-full ${status.dot}`} title={status.label} />
            </Link>

            <nav className="seg hidden md:inline-flex" aria-label="Main">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isCurrent(item.href) ? "page" : undefined}
                  className={`seg-item ${isCurrent(item.href) ? "seg-item-active" : ""}`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => onOpenCommandPalette?.()}
                className="icon-btn"
                title="Search and commands (Ctrl+K)"
                aria-label="Search and commands"
              >
                <Search className="h-[18px] w-[18px]" />
              </button>

              <ThemeSwitcher
                currentTheme={isDarkMode ? "dark" : "light"}
                onThemeChange={onThemeToggle}
              />

              <button
                type="button"
                onClick={() => setSubscribeOpen(true)}
                className="status-btn-primary ml-1.5 hidden sm:inline-flex"
              >
                Subscribe
              </button>

              <button
                type="button"
                className="icon-btn md:hidden"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label="Toggle menu"
                aria-expanded={menuOpen}
              >
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {menuOpen && (
            <nav className="on-page space-y-4 pb-5 pt-2 md:hidden" aria-label="Mobile">
              <ul>
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isCurrent(item.href) ? "page" : undefined}
                      className={`block py-2 text-[26px] font-semibold tracking-[-0.02em] ${
                        isCurrent(item.href) ? "" : "text-[var(--text-muted)]"
                      }`}
                      onClick={() => setMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={menuAction(() => setSubscribeOpen(true))} className="status-btn-primary">
                  Subscribe
                </button>
                {onOpenBadgeStudio && (
                  <button type="button" onClick={menuAction(onOpenBadgeStudio)} className="status-btn-secondary">
                    Status badges
                  </button>
                )}
                {onOpenSLAExport && (
                  <button type="button" onClick={menuAction(onOpenSLAExport)} className="status-btn-secondary">
                    SLA report
                  </button>
                )}
              </div>
            </nav>
          )}
        </div>
      </header>
    </>
  );
}
