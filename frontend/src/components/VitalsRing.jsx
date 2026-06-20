import React from "react";

/**
 * Animated multi-ring health vitals visualization (CSS-only, accessible).
 * value: 0-100. Three concentric rings represent profile / activity / engagement.
 */
export default function VitalsRing({ profile = 0, records = 0, ai = 0, size = 220 }) {
  const ring = (radius, stroke, value, color) => {
    const c = 2 * Math.PI * radius;
    const dash = (value / 100) * c;
    return (
      <circle
        cx={size / 2} cy={size / 2} r={radius}
        fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={`${dash} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: "stroke-dasharray 1.2s cubic-bezier(0.22,1,0.36,1)" }}
      />
    );
  };
  const bg = (radius, stroke) => (
    <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
  );

  return (
    <div className="relative" style={{ width: size, height: size }} aria-label={`Profile ${profile}% complete, ${records} records, ${ai} AI interactions`} data-testid="vitals-ring">
      <svg width={size} height={size} role="img" aria-hidden="true">
        <defs>
          <linearGradient id="grad-em" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
          <linearGradient id="grad-cy" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
          <linearGradient id="grad-bl" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
        {bg(size / 2 - 8, 6)}
        {bg(size / 2 - 28, 6)}
        {bg(size / 2 - 48, 6)}
        {ring(size / 2 - 8, 6, profile, "url(#grad-em)")}
        {ring(size / 2 - 28, 6, Math.min(100, records * 8), "url(#grad-cy)")}
        {ring(size / 2 - 48, 6, Math.min(100, ai * 5), "url(#grad-bl)")}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-white/55">Health Score</div>
          <div className="font-display text-4xl mt-0.5" data-testid="health-score">{profile}<span className="text-white/40 text-xl">%</span></div>
          <div className="text-[11px] text-white/55 mt-1">Profile complete</div>
        </div>
      </div>
    </div>
  );
}
