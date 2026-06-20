import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { BellRing, CalendarDays, FileLock2, Pill, Brain, ShieldAlert, X } from "lucide-react";

export default function NotificationCenter({ open, onClose }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!open) return;
    // Build a friendly synthetic feed from real account data
    (async () => {
      try {
        const [appts, recs] = await Promise.all([api.get("/appointments"), api.get("/records")]);
        const out = [];
        const now = Date.now();
        for (const a of appts.data.slice(0, 3)) {
          const dt = new Date(a.date_time).getTime();
          if (dt > now && dt - now < 1000 * 60 * 60 * 72) {
            out.push({ Icon: CalendarDays, tone: "cyan", k: "Appointment alert", v: `${a.doctor_name} · ${new Date(a.date_time).toLocaleString()}`, tag: "Soon" });
          }
        }
        for (const r of recs.data.slice(0, 3)) {
          out.push({ Icon: FileLock2, tone: "blue", k: "Report uploaded", v: `${r.title} processed`, tag: "Done" });
        }
        // Static helpful items
        out.unshift({ Icon: Pill, tone: "emerald", k: "Medication reminder", v: "Tap Health Profile to add reminders", tag: "Tip" });
        out.push({ Icon: Brain, tone: "cyan", k: "AI is ready", v: "Ask the assistant to decode any report", tag: "Try it" });
        out.push({ Icon: ShieldAlert, tone: "emerald", k: "Emergency profile", v: "Print or share your QR card anytime", tag: "Saved" });
        setItems(out);
      } catch { setItems([]); }
    })();
  }, [open]);

  if (!open) return null;
  const tone = (t) => t === "emerald" ? "bg-emerald-400/15 text-emerald-300 border-emerald-400/30"
    : t === "cyan" ? "bg-cyan-400/15 text-cyan-300 border-cyan-400/30"
    : "bg-blue-400/15 text-blue-300 border-blue-400/30";

  return (
    <div className="fixed inset-0 z-50" data-testid="notif-center">
      <div onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <aside className="absolute right-0 top-0 h-full w-full sm:w-[420px] glass-strong p-5 overflow-y-auto fade-up">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2"><BellRing className="h-5 w-5 text-emerald-300" /> <span className="font-display text-lg">Notifications</span></div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-white/5" data-testid="notif-close"><X className="h-5 w-5" /></button>
        </div>
        {items.length === 0 ? (
          <div className="text-sm text-white/55">No notifications yet — your activity will surface here.</div>
        ) : (
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.025] border border-white/5">
                <div className={`h-9 w-9 rounded-lg border grid place-items-center ${tone(it.tone)}`}><it.Icon className="h-4 w-4" /></div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm">{it.k}</div>
                  <div className="text-xs text-white/50 truncate">{it.v}</div>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border ${tone(it.tone)}`}>{it.tag}</span>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
