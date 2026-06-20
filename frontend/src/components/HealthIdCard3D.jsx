import React, { useRef, useState } from "react";

/**
 * 3D Health-ID card preview with mouse-tilt + animated shine.
 */
export default function HealthIdCard3D({ name = "Asha Sharma", id = "HID-2026-IN-04827" }) {
  const ref = useRef(null);
  const [t, setT] = useState({ rx: 0, ry: 0 });

  const onMove = (e) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setT({ rx: (py - 0.5) * -10, ry: (px - 0.5) * 14 });
  };
  const reset = () => setT({ rx: 0, ry: 0 });

  return (
    <div className="card-3d-wrap w-full max-w-md">
      <div
        ref={ref}
        onMouseMove={onMove}
        onMouseLeave={reset}
        className="card-3d"
        style={{ transform: `rotateX(${t.rx}deg) rotateY(${t.ry}deg)` }}
      >
        <div className="card-3d-inner p-6 md:p-7">
          <div className="card-shine" />

          {/* Header */}
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center font-display font-bold text-[#04111a]">H</div>
              <div>
                <div className="text-[10px] tracking-[0.25em] uppercase text-white/60">Health-ID · India</div>
                <div className="font-display text-base text-white">Digital Health Card</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-300/90">
              <span className="h-2 w-2 rounded-full bg-emerald-400 pulse-dot" />
              VERIFIED
            </div>
          </div>

          {/* User */}
          <div className="mt-6 relative z-10" style={{ transform: "translateZ(40px)" }}>
            <div className="label-tag">Account holder</div>
            <div className="font-display text-2xl md:text-3xl text-white mt-1">{name}</div>
            <div className="font-mono text-xs text-white/60 mt-1">{id}</div>
          </div>

          {/* Stats row */}
          <div className="mt-6 grid grid-cols-3 gap-3 relative z-10" style={{ transform: "translateZ(30px)" }}>
            <Stat k="Blood" v="B+" accent="emerald" />
            <Stat k="Records" v="24" accent="cyan" />
            <Stat k="AI Insight" v="Stable" accent="blue" />
          </div>

          {/* QR + Privacy */}
          <div className="mt-6 flex items-end justify-between gap-4 relative z-10" style={{ transform: "translateZ(20px)" }}>
            <div>
              <div className="label-tag">Privacy</div>
              <div className="mt-1 text-sm text-white/90">End-to-end secured · Consent log on</div>
            </div>
            <QRBlock />
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ k, v, accent }) {
  const colorMap = {
    emerald: "from-emerald-400/30 to-emerald-400/0 text-emerald-300",
    cyan: "from-cyan-400/30 to-cyan-400/0 text-cyan-300",
    blue: "from-blue-400/30 to-blue-400/0 text-blue-300",
  };
  return (
    <div className={`relative rounded-lg p-3 bg-white/[0.03] border border-white/10 overflow-hidden`}>
      <div className={`absolute inset-0 bg-gradient-to-br ${colorMap[accent].split(" ").slice(0,2).join(" ")} opacity-60`} />
      <div className="relative">
        <div className="label-tag">{k}</div>
        <div className={`font-display text-lg ${colorMap[accent].split(" ").pop()}`}>{v}</div>
      </div>
    </div>
  );
}

function QRBlock() {
  // CSS-only QR-style block (decorative)
  return (
    <div className="h-16 w-16 rounded-md bg-white p-1.5 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.6)]">
      <div className="h-full w-full grid grid-cols-5 grid-rows-5 gap-[2px]">
        {[
          1,1,1,0,1, 1,0,1,0,1, 1,1,1,1,0,
          0,1,0,1,1, 1,1,1,0,1,
        ].map((v, i) => (
          <div key={i} className={v ? "bg-[#04111a]" : "bg-white"} />
        ))}
      </div>
    </div>
  );
}
