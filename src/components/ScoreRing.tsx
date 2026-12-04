"use client";

import React from "react";

interface ScoreRingProps {
  score: number;
  threshold?: number;
  size?: number;
  label?: string;
}

export function ScoreRing({
  score,
  threshold = 70,
  size = 112,
  label = "Fit Score",
}: ScoreRingProps) {
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, score));
  const offset = circumference - (clamped / 100) * circumference;
  const passed = clamped >= threshold;

  const strokeColor = passed ? "#10b981" : clamped >= 50 ? "#f59e0b" : "#ef4444";
  const textColor = passed ? "text-emerald-700" : clamped >= 50 ? "text-amber-700" : "text-rose-700";

  return (
    <div className="relative inline-flex flex-col items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 transform">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`text-2xl font-bold tracking-tight ${textColor}`}>{clamped}%</span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">{label}</span>
      </div>
    </div>
  );
}
