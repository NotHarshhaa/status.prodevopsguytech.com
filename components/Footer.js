const LINKS = [
  { href: "https://www.prodevopsguytech.com", label: "Main site" },
  { href: "https://github.com/NotHarshhaa", label: "GitHub" },
  { href: "https://www.linkedin.com/in/harshhaa-vardhan-reddy/", label: "LinkedIn" },
];

export default function Footer() {
  return (
    <footer className="mt-auto pb-12 text-xs text-[var(--text-muted)]">
      <div className="status-container-wide flex flex-col gap-4 sm:flex-row sm:justify-between sm:gap-12">
        <p className="max-w-[640px]">
          Scheduled checks run four times a day, and this page also checks every service live while
          it is open. Uptime counts recorded checks only, so days without checks show as no data.
          © {new Date().getFullYear()} ProDevOpsGuy Tech.
        </p>
        <ul className="flex shrink-0 gap-5">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noopener noreferrer" className="status-link">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
