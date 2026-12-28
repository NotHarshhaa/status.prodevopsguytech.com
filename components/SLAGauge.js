import React, { useEffect, useRef } from "react";

const SLAGauge = ({ sites = [] }) => {
  const canvasRef = useRef(null);

  // Calculate SLA
  const operationalCount = sites.filter(
    (s) => s.status === "operational"
  ).length;
  const sla =
    sites.length > 0 ? (operationalCount / sites.length) * 100 : 100;
  const slaDisplay = sla.toFixed(1);

  // Draw arc gauge
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const size = 140;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const radius = 55;
    const startAngle = Math.PI * 0.75;
    const endAngle = Math.PI * 2.25;
    const lineWidth = 12;

    // Background arc
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.strokeStyle = "rgba(156,163,175,0.2)";
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.stroke();

    // Determine color based on SLA
    let color;
    if (sla >= 99) color = "#34c759"; // green
    else if (sla >= 95) color = "#ff9f0a"; // amber
    else color = "#ff3b30"; // red

    // Filled arc
    const fillEnd =
      startAngle + ((endAngle - startAngle) * sla) / 100;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, fillEnd);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.stroke();
  }, [sla]);

  const getSLALabel = () => {
    if (sla >= 99.9) return "Excellent";
    if (sla >= 99) return "Great";
    if (sla >= 95) return "Fair";
    return "Needs Attention";
  };

  const getSLAColor = () => {
    if (sla >= 99) return "text-green-600 dark:text-green-400";
    if (sla >= 95) return "text-amber-600 dark:text-amber-400";
    return "text-red-600 dark:text-red-400";
  };

  return (
    <div
      className="status-card-static flex flex-col items-center p-[22px]"
    >

      <p className="self-start text-base font-semibold">Up right now</p>

      {/* Canvas gauge */}
      <div className="relative flex items-center justify-center my-1">
        <canvas ref={canvasRef} />
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-2xl font-semibold ${getSLAColor()}`}>
            {slaDisplay}%
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {getSLALabel()}
          </span>
        </div>
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-4 mt-2 w-full justify-center">
        <div className="text-center">
          <p className="text-lg font-semibold text-gray-900 dark:text-white">
            {operationalCount}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Healthy
          </p>
        </div>
        <div className="h-8 w-px bg-gray-200 dark:bg-gray-700" />
        <div className="text-center">
          <p className="text-lg font-semibold text-gray-900 dark:text-white">
            {sites.length - operationalCount}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Issues
          </p>
        </div>
        <div className="h-8 w-px bg-gray-200 dark:bg-gray-700" />
        <div className="text-center">
          <p className="text-lg font-semibold text-gray-900 dark:text-white">
            {sites.length}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Total
          </p>
        </div>
      </div>
    </div>
  );
};

export default SLAGauge;
