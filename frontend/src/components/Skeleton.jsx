import React from "react";

export function Skeleton({ className = "", w, h, rounded = "rounded-lg" }) {
  return (
    <div
      aria-hidden="true"
      className={`${rounded} bg-white/[0.04] border border-white/5 relative overflow-hidden ${className}`}
      style={{ width: w, height: h }}
    >
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.6s_infinite] bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
    </div>
  );
}

export function SkeletonText({ lines = 3 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={`skel-text-${i}`} h="0.7rem" className={i === lines - 1 ? "w-2/3" : "w-full"} />
      ))}
    </div>
  );
}
