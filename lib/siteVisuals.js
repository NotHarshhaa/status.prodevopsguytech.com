import {
  BarChart3,
  BookOpen,
  Boxes,
  Briefcase,
  Cloud,
  FolderGit2,
  Globe,
  GraduationCap,
  Laptop,
  Newspaper,
  Rocket,
  ScrollText,
  Wrench,
} from "lucide-react";

/** Icon, tile colour and short label for each monitored service */
export const SITE_VISUALS = {
  main: { icon: Rocket, color: "#0a84ff", short: "Main" },
  projects: { icon: Laptop, color: "#5e5ce6", short: "Projects" },
  docs: { icon: BookOpen, color: "#ff6b22", short: "Docs" },
  repos: { icon: FolderGit2, color: "#8e5a3c", short: "Repos" },
  jobs: { icon: Briefcase, color: "#12a594", short: "Jobs" },
  blog: { icon: Newspaper, color: "#ff375f", short: "Blog" },
  cloud: { icon: Cloud, color: "#32a5e7", short: "Cloud" },
  docker2k8s: { icon: Boxes, color: "#2f6fed", short: "K8s" },
  cheatsheet: { icon: ScrollText, color: "#bf5af2", short: "Cheats" },
  monitoring: { icon: BarChart3, color: "#28a745", short: "Monitor" },
  interviews: { icon: GraduationCap, color: "#e0144c", short: "Interview" },
  devopstools: { icon: Wrench, color: "#636366", short: "Tools" },
};

const FALLBACK = { icon: Globe, color: "#636366", short: null };

export function getSiteVisual(site) {
  const visual = SITE_VISUALS[site?.id] || FALLBACK;
  return { ...visual, short: visual.short || site?.name || "Service" };
}
