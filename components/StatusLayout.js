import Head from "next/head";
import Header from "./Header";
import Footer from "./Footer";

export default function StatusLayout({
  children,
  isDarkMode,
  onThemeToggle,
  overallStatus = "operational",
  title = "ProDevOpsGuy Status",
  description = "Real-time status of ProDevOpsGuy Tech platforms and services.",
  heroTitle,
  heroDescription,
  heroAside,
  onOpenCommandPalette,
  onOpenBadgeStudio,
  onOpenSLAExport,
}) {
  return (
    <div
      className={`status-page ${isDarkMode ? "dark" : ""}`}
      suppressHydrationWarning
    >
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content={description} />
        <meta name="color-scheme" content={isDarkMode ? "dark" : "light"} />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </Head>

      <Header
        isDarkMode={isDarkMode}
        onThemeToggle={onThemeToggle}
        overallStatus={overallStatus}
        onOpenCommandPalette={onOpenCommandPalette}
        onOpenBadgeStudio={onOpenBadgeStudio}
        onOpenSLAExport={onOpenSLAExport}
      />

      <main className="flex-grow pb-16">
        {heroTitle && (
          <PageHeadline title={heroTitle} description={heroDescription} aside={heroAside} />
        )}
        {children}
      </main>

      <Footer />
    </div>
  );
}

/** Large two-tone headline: the title in black, the detail in grey */
export function PageHeadline({ title, description, aside }) {
  return (
    <div className="status-container-wide pb-9 pt-10 sm:pt-12">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
        <h1 className="headline max-w-[720px]">
          {title}.{" "}
          {description && <span className="text-[var(--text-muted)]">{description}</span>}
        </h1>
        {aside && (
          <div className="shrink-0 pb-1.5 text-sm text-[var(--text-muted)] lg:max-w-[310px]">
            {aside}
          </div>
        )}
      </div>
    </div>
  );
}
