import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, ArrowRight, X, CheckCircle2 } from "lucide-react";

const KEY = "hid_onboarded_v1";

export default function OnboardingModal({ user }) {
  const [open, setOpen] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    if (!user) return;
    if (!localStorage.getItem(KEY)) setOpen(true);
  }, [user]);

  if (!open) return null;
  const close = () => { localStorage.setItem(KEY, "1"); setOpen(false); };
  const go = (path) => { close(); nav(path); };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="onb-title" data-testid="onboarding-modal">
      <div onClick={close} className="absolute inset-0 bg-black/70 backdrop-blur-md" />
      <div className="relative w-full max-w-lg glass-strong rounded-2xl p-7 fade-up">
        <button onClick={close} aria-label="Close" data-testid="onb-close"
          className="absolute top-3 right-3 p-2 rounded-full hover:bg-white/5 text-white/60">
          <X className="h-4 w-4" />
        </button>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs uppercase tracking-widest text-emerald-300">
          <Sparkles className="h-3.5 w-3.5" /> Welcome to Health-ID
        </div>
        <h2 id="onb-title" className="font-display text-3xl tracking-tighter mt-4">
          Hi {user?.full_name?.split(" ")[0] || "there"} — let's set you up
        </h2>
        <p className="text-sm text-white/60 mt-2">Three quick steps to unlock the full command center.</p>

        <ol className="mt-5 space-y-3">
          {[
            { k: "Complete your health profile", v: "Blood group, allergies, ICE contact.", path: "/app/profile" },
            { k: "Add your first record", v: "Upload a lab report or prescription.", path: "/app/records" },
            { k: "Meet the AI Health Brain", v: "Ask it to decode any report in your language.", path: "/app/assistant" },
          ].map((s, i) => (
            <li key={s.k} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/5 hover:border-emerald-400/30 transition cursor-pointer"
              onClick={() => go(s.path)} role="button" tabIndex={0}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && go(s.path)}
              data-testid={`onb-step-${i}`}>
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-400/30 to-cyan-400/20 border border-emerald-400/30 grid place-items-center font-display text-sm">
                {i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-white/90">{s.k}</div>
                <div className="text-xs text-white/50">{s.v}</div>
              </div>
              <ArrowRight className="h-4 w-4 text-white/40" />
            </li>
          ))}
        </ol>

        <div className="mt-6 flex items-center justify-between">
          <button onClick={close} data-testid="onb-skip" className="text-xs text-white/55 hover:text-white">Skip for now</button>
          <button onClick={() => go("/app/profile")} data-testid="onb-start" className="btn-primary text-sm">
            <CheckCircle2 className="h-4 w-4" /> Start setup
          </button>
        </div>
      </div>
    </div>
  );
}
