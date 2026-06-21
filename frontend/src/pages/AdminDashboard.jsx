import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { Toaster, toast } from "sonner";
import { Shield, LogOut, CheckCircle2, XCircle, Stethoscope, Clock, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";

const TABS = [
  { k: "pending", label: "Pending" },
  { k: "approved", label: "Approved" },
  { k: "rejected", label: "Rejected" },
];

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [tab, setTab] = useState("pending");
  const [items, setItems] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState("");

  const load = () => {
    setItems(null);
    api.get("/admin/doctors", { params: { status: tab } }).then((r) => setItems(r.data)).catch(() => setItems([]));
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [tab]);

  const review = async (doc, approve, why = "") => {
    try {
      await api.post(`/admin/doctors/${doc.id}/review`, { approve, reason: why });
      toast.success(approve ? "Approved" : "Rejected");
      setRejecting(null); setReason("");
      load();
    } catch (e) { toast.error(e?.response?.data?.detail || "Failed"); }
  };

  const handleLogout = () => { nav("/", { replace: true }); setTimeout(logout, 0); };

  return (
    <div className="min-h-screen text-white p-4 md:p-8 max-w-6xl mx-auto" data-testid="admin-page">
      <Toaster theme="dark" position="top-right" />
      <header className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center text-[#04111a] font-display font-bold">H</div>
          <div>
            <div className="label-tag text-emerald-300/90 inline-flex items-center gap-1.5"><Shield className="h-3.5 w-3.5" /> Admin console</div>
            <div className="font-display text-xl">Health-ID · Doctor verification</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/55 hidden sm:inline">{user?.email}</span>
          <button onClick={handleLogout} className="btn-ghost text-sm" data-testid="admin-logout"><LogOut className="h-4 w-4" /> Logout</button>
        </div>
      </header>

      <div className="flex items-center gap-2 mb-5">
        {TABS.map((t) => (
          <button key={t.k} onClick={() => setTab(t.k)} data-testid={`admin-tab-${t.k}`}
            className={`px-3 py-1.5 rounded-full text-xs uppercase tracking-widest border transition-all ${
              tab === t.k ? "bg-gradient-to-r from-emerald-400/25 to-cyan-400/15 text-emerald-200 border-emerald-400/40"
              : "bg-white/[0.03] border-white/10 text-white/65 hover:text-white"}`}>{t.label}</button>
        ))}
      </div>

      {items === null ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={`adm-${i}`} h="6rem" rounded="rounded-2xl" />)}</div>
      ) : items.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-white/55">No {tab} doctors.</div>
      ) : (
        <ul className="space-y-3">
          {items.map((d) => (
            <li key={d.id} className="glass-card p-5" data-testid={`admin-doc-${d.id}`}>
              <div className="flex flex-wrap items-start gap-4">
                <div className="h-12 w-12 rounded-xl bg-emerald-500/15 border border-emerald-400/30 grid place-items-center">
                  <Stethoscope className="h-5 w-5 text-emerald-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-display text-lg">Dr. {d.full_name?.replace(/^Dr\.?\s*/i, "")}</div>
                  <div className="text-xs text-white/55">{d.email} · Joined {new Date(d.created_at).toLocaleDateString()}</div>
                  <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <Pair k="Specialty" v={d.doctor_profile?.specialty || "—"} />
                    <Pair k="License #" v={d.doctor_profile?.license_no || "—"} />
                    <Pair k="Hospital" v={d.doctor_profile?.hospital || "—"} />
                    <Pair k="Phone" v={d.doctor_profile?.phone || "—"} />
                  </div>
                  {d.doctor_profile?.bio && <p className="mt-2 text-xs text-white/65">{d.doctor_profile.bio}</p>}
                  {d.rejection_reason && <p className="mt-2 text-xs text-red-300">Rejected: {d.rejection_reason}</p>}
                </div>
                <StatusBadge status={d.doctor_status} />
              </div>
              {tab === "pending" && (
                <div className="mt-4 flex gap-2">
                  <button onClick={() => review(d, true)} className="btn-primary text-sm" data-testid={`admin-approve-${d.id}`}>
                    <CheckCircle2 className="h-4 w-4" /> Approve
                  </button>
                  {rejecting === d.id ? (
                    <form onSubmit={(e) => { e.preventDefault(); review(d, false, reason); }} className="flex gap-2 flex-1">
                      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason"
                        className="input-dark text-sm flex-1" data-testid={`admin-reason-${d.id}`} required />
                      <button type="submit" className="text-sm px-4 py-2 rounded-full bg-red-500/20 text-red-200 border border-red-400/30" data-testid={`admin-reject-confirm-${d.id}`}>Confirm</button>
                    </form>
                  ) : (
                    <button onClick={() => setRejecting(d.id)} className="text-sm inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/15 text-red-200 border border-red-400/30" data-testid={`admin-reject-${d.id}`}>
                      <XCircle className="h-4 w-4" /> Reject
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Pair({ k, v }) {
  return <div><div className="label-tag">{k}</div><div className="text-white/85 mt-0.5 truncate">{v}</div></div>;
}
function StatusBadge({ status }) {
  const map = {
    pending: { cls: "bg-amber-500/15 text-amber-200 border-amber-400/30", Icon: Clock, txt: "Pending" },
    approved: { cls: "bg-emerald-500/15 text-emerald-200 border-emerald-400/30", Icon: CheckCircle2, txt: "Approved" },
    rejected: { cls: "bg-red-500/15 text-red-200 border-red-400/30", Icon: XCircle, txt: "Rejected" },
  }[status] || { cls: "bg-white/[0.04] text-white/45 border-white/10", Icon: Sparkles, txt: status || "—" };
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] uppercase tracking-widest px-2 py-1 rounded-full border ${map.cls}`}>
      <map.Icon className="h-3 w-3" /> {map.txt}
    </span>
  );
}
