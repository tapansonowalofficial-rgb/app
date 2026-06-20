import React from "react";
import { useAuth } from "@/context/AuthContext";
import HealthTimeline from "@/components/HealthTimeline";
import { History } from "lucide-react";

export default function Timeline() {
  const { lang } = useAuth();
  return (
    <div className="space-y-6 max-w-3xl" data-testid="timeline-page">
      <div>
        <div className="label-tag text-emerald-300/90 inline-flex items-center gap-1.5"><History className="h-3.5 w-3.5" /> Health Timeline</div>
        <h1 className="font-display text-4xl tracking-tighter mt-2">Your complete journey</h1>
        <p className="text-white/55 mt-2 text-sm max-w-xl">Every record, consultation and AI conversation, ordered chronologically.</p>
      </div>
      <HealthTimeline limit={50} showAllLink={false} compact={false} />
    </div>
  );
}
