import React from "react";

/** Animated background: floating orbs + grid lines + soft particles. */
export default function FxBackground({ variant = "hero" }) {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
      <div className="absolute inset-0 grid-bg opacity-60" />
      <div className="orb orb-emerald float-1" style={{ width: 480, height: 480, top: -120, right: -100 }} />
      <div className="orb orb-cyan float-2" style={{ width: 380, height: 380, top: 220, left: -120 }} />
      <div className="orb orb-blue float-1" style={{ width: 360, height: 360, bottom: -160, right: 80, animationDelay: "2s" }} />
      {variant === "hero" && (
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent" />
      )}
    </div>
  );
}
