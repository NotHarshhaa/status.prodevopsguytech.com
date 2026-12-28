import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, XCircle, X, ChevronRight } from "lucide-react";

const IncidentBanner = ({ sites = [] }) => {
  const [dismissedKey, setDismissedKey] = useState(null);

  // Find sites with issues
  const outages = sites.filter((s) => s.status === "outage");
  const degraded = sites.filter((s) => s.status === "degraded");

  const hasIssues = outages.length > 0 || degraded.length > 0;

  // Dismissing hides this set of issues only; new ones show again
  const issueKey = [...outages, ...degraded].map((s) => `${s.id}:${s.status}`).join();

  if (!hasIssues || dismissedKey === issueKey) return null;

  const isOutage = outages.length > 0;
  const affectedSites = isOutage ? outages : degraded;
  const issueType = isOutage ? "outage" : "degraded performance";

  const bannerConfig = isOutage
    ? {
        bg: "bg-red-100 dark:bg-red-950/40",
        text: "text-red-900 dark:text-red-100",
        icon: (
          <XCircle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0" />
        ),
      }
    : {
        bg: "bg-amber-100 dark:bg-amber-950/40",
        text: "text-amber-900 dark:text-amber-100",
        icon: (
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
        ),
      };

  return (
    <AnimatePresence>
      <motion.div
        className={`rounded-2xl ${bannerConfig.bg} px-5 py-4 overflow-hidden`}
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: "auto", opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {bannerConfig.icon}

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`text-sm font-semibold ${bannerConfig.text}`}>
                  {affectedSites.length === 1
                    ? `${affectedSites[0].name} is experiencing ${issueType}`
                    : `${affectedSites.length} services currently experiencing ${issueType}`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <a
              href="#components"
              className={`hidden sm:inline-flex items-center gap-1 text-xs font-semibold hover:underline ${
                isOutage ? "text-red-700 dark:text-red-300" : "text-amber-700 dark:text-amber-300"
              }`}
            >
              <span>Inspect</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setDismissedKey(issueKey)}
              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
              aria-label="Dismiss banner"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default IncidentBanner;
