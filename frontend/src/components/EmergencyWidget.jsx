import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, Phone, ArrowUpRight } from "lucide-react";

export default function EmergencyWidget({ profile = {} }) {
  const blood = profile.blood_group || "—";
  const allergies = profile.allergies || [];
  const ecName = profile.emergency_contact_name;
  const ecPhone = profile.emergency_contact_phone;
  return (
    <div className="relative rounded-2xl border border-red-400/25 bg-gradient-to-br from-red-500/[0.08] to-transparent p-5 overflow-hidden" data-testid="emg-widget">
      <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-red-500/20 blur-3xl pointer-events-none" />
      <div className="relative flex items-start gap-3">
        <div className="h-10 w-10 rounded-lg bg-red-500/15 border border-red-400/30 grid place-items-center">
          <ShieldAlert className="h-5 w-5 text-red-300" strokeWidth={1.6} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="label-tag text-red-300/90">Emergency Profile</div>
            <Link to="/app/emergency" className="text-[10px] uppercase tracking-widest text-red-300/80 hover:text-red-200 inline-flex items-center gap-1" data-testid="emg-widget-link">
              Open <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="font-display text-xl mt-1">Blood: <span className="text-red-300">{blood}</span></div>
          {allergies.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1">
              {allergies.slice(0, 4).map((a) => (
                <span key={a} className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-red-500/15 text-red-200 border border-red-400/30">{a}</span>
              ))}
              {allergies.length > 4 && <span className="text-[10px] text-white/55">+{allergies.length - 4} more</span>}
            </div>
          ) : (
            <div className="text-xs text-white/45 mt-1.5">No known allergies on file</div>
          )}
          {ecName && (
            <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs text-white/55">ICE contact</div>
                <div className="text-sm truncate">{ecName}</div>
              </div>
              {ecPhone && (
                <a href={`tel:${ecPhone}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-500/20 border border-red-400/30 text-red-200 text-xs hover:bg-red-500/30 transition" data-testid="emg-widget-call">
                  <Phone className="h-3 w-3" /> Call
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
