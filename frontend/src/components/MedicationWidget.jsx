import React from "react";
import { Link } from "react-router-dom";
import { Pill, ArrowUpRight, Clock } from "lucide-react";

/** Compact medication snapshot pulling from health profile. */
export default function MedicationWidget({ profile = {} }) {
  const meds = (profile.medications || []).slice(0, 4);
  const times = ["08:00", "13:30", "21:00", "08:00"];
  return (
    <div className="relative rounded-2xl border border-cyan-400/25 bg-gradient-to-br from-cyan-500/[0.08] to-transparent p-5 overflow-hidden" data-testid="med-widget">
      <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-cyan-500/20 blur-3xl pointer-events-none" />
      <div className="relative flex items-start gap-3">
        <div className="h-10 w-10 rounded-lg bg-cyan-500/15 border border-cyan-400/30 grid place-items-center">
          <Pill className="h-5 w-5 text-cyan-300" strokeWidth={1.6} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="label-tag text-cyan-300/90">Medications</div>
            <Link to="/app/profile" className="text-[10px] uppercase tracking-widest text-cyan-300/80 hover:text-cyan-200 inline-flex items-center gap-1" data-testid="med-widget-link">
              Manage <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          {meds.length === 0 ? (
            <div className="text-sm text-white/55 mt-2">No medications listed. Add them in your profile to enable reminders.</div>
          ) : (
            <ul className="mt-3 space-y-2">
              {meds.map((m, i) => (
                <li key={m} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate text-white/90">{m}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-cyan-200/90 font-mono">
                    <Clock className="h-3 w-3" /> {times[i]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
