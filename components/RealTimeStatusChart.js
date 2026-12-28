import { useMemo, useState } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Activity } from "lucide-react";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

const RANGES = [
  { value: "24h", label: "24 Hours", hours: 24, source: "hourlyData" },
  { value: "48h", label: "48 Hours", hours: 48, source: "hourlyData" },
  { value: "7d", label: "7 Days", hours: 24 * 7, source: "dailyData" },
  { value: "30d", label: "30 Days", hours: 24 * 30, source: "dailyData" },
];

/** Recorded points inside the range, plus the current live check */
function buildSeries(range, history, current) {
  const cutoff = Date.now() - range.hours * 60 * 60 * 1000;
  const daily = range.source === "dailyData";
  const points = (history?.[range.source] || [])
    .filter((p) => new Date(p.timestamp).getTime() >= cutoff)
    .map((p) => ({
      time: new Date(p.timestamp),
      value: (daily ? p.avgResponseTime : p.responseTime) ?? null,
    }));

  if (current?.lastChecked && !daily) {
    points.push({
      time: new Date(current.lastChecked),
      value: current.responseTime ?? null,
    });
  }

  return {
    labels: points.map(({ time }) =>
      daily
        ? time.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
        : time.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }),
    ),
    data: points.map((p) => p.value),
  };
}

/**
 * RealTimeStatusChart Component
 *
 * Plots the response times recorded for a site
 */
const RealTimeStatusChart = ({
  site = null,
  history = null,
  siteName = "Unknown Site",
  className = "",
  timeRange = "24h",
  embedded = false,
}) => {
  const [selectedTimeRange, setSelectedTimeRange] = useState(timeRange);

  const { labels, data } = useMemo(
    () =>
      buildSeries(
        RANGES.find((r) => r.value === selectedTimeRange) || RANGES[0],
        history,
        site,
      ),
    [selectedTimeRange, history, site],
  );
  const values = data.filter((v) => v != null);

  const chartData = {
    labels,
    datasets: [
      {
        label: "Response Time (ms)",
        data,
        fill: true,
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        borderColor: "rgba(59, 130, 246, 1)",
        borderWidth: 2,
        pointBackgroundColor: "rgba(59, 130, 246, 1)",
        pointBorderColor: "#fff",
        pointHoverBackgroundColor: "#fff",
        pointHoverBorderColor: "rgba(59, 130, 246, 1)",
        pointRadius: 3,
        pointHoverRadius: 5,
        tension: 0.4,
      },
    ],
  };

  // Chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 1000,
      easing: "easeOutQuart",
    },
    scales: {
      y: {
        beginAtZero: false,
        grid: {
          color: "rgba(156, 163, 175, 0.05)",
        },
        ticks: {
          color: "rgb(156, 163, 175)",
          callback: (value) => `${value}ms`,
        },
        title: {
          display: true,
          text: "Response Time",
          color: "rgb(156, 163, 175)",
        },
      },
      x: {
        grid: {
          color: "rgba(156, 163, 175, 0.05)",
        },
        ticks: {
          color: "rgb(156, 163, 175)",
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 8,
        },
      },
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: "rgba(0, 0, 0, 0.9)",
        titleColor: "rgb(243, 244, 246)",
        bodyColor: "rgb(243, 244, 246)",
        borderColor: "rgba(107, 114, 128, 0.5)",
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
        displayColors: false,
        callbacks: {
          title: (tooltipItems) => {
            return `${siteName} - ${tooltipItems[0].label}`;
          },
          label: (context) => {
            if (context.raw === null) return "No response";
            return `Response Time: ${context.raw}ms`;
          },
        },
      },
    },
    interaction: {
      mode: "index",
      intersect: false,
    },
    elements: {
      line: {
        cubicInterpolationMode: "monotone",
      },
    },
  };

  const tabClass = (active) =>
    `px-3 py-1 text-xs font-medium rounded-md border transition-colors ${
      active
        ? "bg-[#0969da] text-white border-[#0969da] dark:bg-[#238636] dark:border-[#238636]"
        : "bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--page-bg)]"
    }`;

  return (
    <div className={embedded ? className : `status-card p-4 sm:p-5 ${className}`}>
      {!embedded && (
        <div className="flex items-center gap-2 mb-4">
          <Activity className="h-4 w-4 text-[#0969da] dark:text-[#58a6ff]" />
          <h3 className="text-base font-semibold truncate">{siteName} Performance</h3>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-4">
        {RANGES.map((range) => (
          <button
            key={range.value}
            type="button"
            onClick={() => setSelectedTimeRange(range.value)}
            className={tabClass(selectedTimeRange === range.value)}
          >
            {range.label}
          </button>
        ))}
      </div>

      <div className="relative h-56 sm:h-64">
        {values.length ? (
          <Line data={chartData} options={chartOptions} />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-[var(--text-muted)]">
            No checks recorded in this period
          </div>
        )}
      </div>

      {values.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mt-4 text-center">
          {[
            {
              label: "Avg",
              value: Math.round(values.reduce((a, b) => a + b, 0) / values.length),
              color: "text-[#0969da] dark:text-[#58a6ff]",
            },
            {
              label: "Min",
              value: Math.min(...values),
              color: "text-emerald-600 dark:text-emerald-400",
            },
            {
              label: "Max",
              value: Math.max(...values),
              color: "text-red-600 dark:text-red-400",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-md border border-[var(--border)] bg-[var(--page-bg)] p-2"
            >
              <div className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                {stat.label}
              </div>
              <div className={`text-base font-semibold tabular-nums ${stat.color}`}>
                {stat.value}ms
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RealTimeStatusChart;
