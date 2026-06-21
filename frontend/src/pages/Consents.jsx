import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { ShieldCheck, Stethoscope, Check, X, Clock } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import EmptyState from "@/components/EmptyState";

export default function Consents() {
  const [items, setItems] = useState(null);
  const load = () => api.get("/consent/incoming").then((r) => setItems(r.data)).catch(() => setItems([]));
  useEffect(() => {
    load();
    const onFocus = () => load();
    const onVis = () => { if (document.visibilityState === "visible") load(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    const interval = setInterval(load, 30000);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
      clearInterval(interval);
    };
  }, []);

  const respond = async (c, approve) => {
    try {
      await api.post(`/consent/${c.id}/respond`, { approve });
      toast.success(approve ? "Access granted" : "Request rejected");
      load();
    } catch { toast.error("Failed"); }
  };

  const revoke = async (c) => {
    if (!window.confirm(`Revoke access for Dr. ${c.doctor_name}?`)) return;
    await api.post(`/consent/${c.id}/revoke`);
    toast.success("Revoked");
    load();
  };

  return (
    <div className="space-y-6 max-w-3xl" data-testid="consents-page">
      <div>
        <div className="label-tag text-emerald-300/90 inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> Consent</div>
        <h1 className="font-display text-4xl tracking-tighter mt-2">Doctor access</h1>
        <p className="text-white/55 mt-2 text-sm max-w-xl">Approve or revoke a doctor's access to your records. You're always in control — revoke at any time.</p>
      </div>

      {items === null ? (
        <div className="space-y-2">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={`c-skel-${i}`} h="5rem" rounded="rounded-2xl" />)}</div>
      ) : items.length === 0 ? (
        <div data-testid="consents-empty">
          <EmptyState Icon={Stethoscope} title="No doctor requests yet"
            description="When a doctor requests access to your health profile, the request will appear here for your approval." />
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((c) => (
            <li key={c.id} className="glass-card p-5" data-testid={`consent-${c.id}`}>
              <div className="flex flex-wrap items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-emerald-500/15 border border-emerald-400/30 grid place-items-center">
                  <Stethoscope className="h-5 w-5 text-emerald-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-display text-base">Dr. {c.doctor_name?.replace(/^Dr\.?\s*/i, "") || c.doctor_name}</div>
                  {c.purpose && <div className="text-xs text-white/55 mt-0.5">"{c.purpose}"</div>}
                  <div className="text-[10px] uppercase tracking-widest text-white/40 mt-1">Requested {new Date(c.requested_at).toLocaleString()}</div>
                </div>
                <StatusPill status={c.status} />
              </div>
              {c.status === "pending" && (
                <div className="mt-4 flex gap-2">
                  <button onClick={() => respond(c, true)} className="btn-primary text-sm" data-testid={`consent-approve-${c.id}`}>
                    <Check className="h-4 w-4" /> Approve
                  </button>
                  <button onClick={() => respond(c, false)} className="btn-ghost text-sm" data-testid={`consent-reject-${c.id}`}>
                    <X className="h-4 w-4" /> Reject
                  </button>
                </div>
              )}
              {c.status === "approved" && (
                <div className="mt-4">
                  <button onClick={() => revoke(c)} data-testid={`consent-revoke-${c.id}`}
                    className="text-sm inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/15 text-red-200 border border-red-400/30 hover:bg-red-500/25 transition">
                    <X className="h-4 w-4" /> Revoke access
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StatusPill({ status }) {
  const map = {
    pending: { cls: "bg-amber-500/15 text-amber-200 border-amber-400/30", Icon: Clock, txt: "Pending" },
    approved: { cls: "bg-emerald-500/15 text-emerald-200 border-emerald-400/30", Icon: Check, txt: "Approved" },
    rejected: { cls: "bg-white/[0.04] text-white/45 border-white/10", Icon: X, txt: "Rejected" },
    revoked: { cls: "bg-red-500/15 text-red-200 border-red-400/30", Icon: X, txt: "Revoked" },
  }[status] || { cls: "bg-white/[0.04] text-white/45 border-white/10", Icon: Clock, txt: status };
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] uppercase tracking-widest px-2 py-1 rounded-full border ${map.cls}`}>
      <map.Icon className="h-3 w-3" /> {map.txt}
    </span>
  );
}
