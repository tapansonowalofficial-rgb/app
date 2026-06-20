import React from "react";
import { Brain, Sparkles, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

/** Animated AI Health Brain panel — pulses subtly, invites the user to converse. */
export default function HealthBrain({ messageCount = 0 }) {
  return (
    <div className="relative glass-strong rounded-2xl p-6 overflow-hidden">
      <div className="absolute -top-12 -right-12 h-44 w-44 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-12 h-44 w-44 rounded-full bg-cyan-400/15 blur-3xl pointer-events-none" />

      <div className="relative flex items-start gap-4">
        <BrainOrb />
        <div className="flex-1 min-w-0">
          <div className="label-tag text-emerald-300/90 inline-flex items-center gap-1.5"><Sparkles className="h-3 w-3" /> AI Health Brain</div>
          <h2 className="font-display text-2xl tracking-tight mt-1.5">Always-on health intelligence</h2>
          <p className="text-sm text-white/60 mt-2 max-w-md leading-relaxed">
            Decode any lab report, simplify a prescription, prepare for your next visit — in your language, on demand. Health-ID has processed <span className="text-emerald-300 font-medium">{messageCount}</span> conversations for you.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/app/assistant" data-testid="brain-cta" className="btn-primary text-sm">
              <Brain className="h-4 w-4" /> Open AI Brain
            </Link>
            <Link to="/app/timeline" className="btn-ghost text-sm">
              View timeline <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function BrainOrb() {
  return (
    <div className="relative h-16 w-16 flex-shrink-0">
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-400/30 to-cyan-400/20 border border-emerald-400/30" />
      <div className="absolute inset-2 rounded-xl bg-[#0a1424] grid place-items-center">
        <Brain className="h-7 w-7 text-emerald-300" strokeWidth={1.5} />
      </div>
      <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-emerald-400 pulse-dot" aria-hidden="true" />
    </div>
  );
}
