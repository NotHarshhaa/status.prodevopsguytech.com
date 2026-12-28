import { getSiteVisual } from "../lib/siteVisuals";

/** Rounded app-style tile that identifies a service */
export default function SiteIcon({ site, size = 56 }) {
  const { icon: Icon, color } = getSiteVisual(site);
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center text-white"
      style={{ width: size, height: size, borderRadius: size * 0.25, background: color }}
    >
      <Icon style={{ width: size * 0.46, height: size * 0.46 }} strokeWidth={1.8} />
    </span>
  );
}
