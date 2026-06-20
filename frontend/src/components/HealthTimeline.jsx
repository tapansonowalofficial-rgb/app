import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { FileText, Calendar, Bot, History } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import EmptyState from "@/components/EmptyState";
import { Link } from "react-router-dom";

const ICONS = { record: FileText, appointment: Calendar, ai: Bot };
const TONES = { record: "emerald", appointment: "cyan", ai: "blue" };
const TONE_CLS = {
  emerald: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  cyan: "bg-cyan-500/15 text-cyan-300 border-cyan-400/30",
  blue: "bg-blue-500/15 text-blue-300 border-blue-400/30",
};

export default function HealthTimeline({ limit = 5, showAllLink = true, compact = true }) {
  const [items, setItems] = useState(null);

  useEffect(() => {
    let alive = true;
    api.get("/timeline", { params: { limit: 30 } })
      .then((r) => { if (alive) setItems(r.data); })
      .catch(() => { if (alive) setItems([]); });
    return () => { alive = false; };
  }, []);

  if (items === null) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={`tl-skel-${i}`} h="3rem" rounded="rounded-xl" />)}
      </div>
    );
  }
  if (items.length === 0) {
    return <EmptyState Icon={History} title="Your timeline begins here" description="Upload a record, book an appointment, or chat with the AI Brain — every action lands here." />;
  }

  const list = compact ? items.slice(0, limit) : items;

  return (
    <div className="relative">
      <div className="absolute left-[18px] top-2 bottom-2 w-px bg-gradient-to-b from-emerald-400/40 via-cyan-400/30 to-transparent" aria-hidden="true" />
      <ul className="space-y-3">
        {list.map((it, i) => {
          const Icon = ICONS[it.type] || History;
          return (
            <li key={`${it.type}-${it.ref_id || i}`} data-testid={`tl-item-${i}`} className="relative flex items-start gap-4 fade-up" style={{ animationDelay: `${i * 60}ms` }}>
              <div className={`relative z-10 h-9 w-9 rounded-full border grid place-items-center ${TONE_CLS[TONES[it.type]]}`}>
                <Icon className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div className="flex-1 min-w-0 glass rounded-xl p-3">
                <div className="text-sm text-white/90 truncate">{it.title}</div>
                <div className="text-xs text-white/50 mt-0.5 flex items-center gap-2">
                  <span className="capitalize">{it.subtitle}</span>
                  <span className="opacity-50">·</span>
                  <time>{new Date(it.at).toLocaleString()}</time>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {showAllLink && items.length > limit && (
        <div className="mt-4 text-right">
          <Link to="/app/timeline" className="text-xs text-emerald-300 hover:text-emerald-200" data-testid="timeline-view-all">View full timeline →</Link>
        </div>
      )}
    </div>
  );
}
