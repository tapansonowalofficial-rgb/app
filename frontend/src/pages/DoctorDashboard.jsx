import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Search, UserPlus, ArrowUpRight, Clock, CheckCircle2, XCircle, Stethoscope } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import EmptyState from "@/components/EmptyState";

export default function DoctorDashboard() {
  const [items, setItems] = useState(null);
  const [form, setForm] = useState({ patient_email: "", purpose: "" });
  const [open, setOpen] = useState(false);

  const load = () => api.get("/doctor/patients").then((r) => setItems(r.data)).catch(() => setItems([]));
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

  const request = async (e) => {
    e.preventDefault();
    try {
      await api.post("/consent/request", form);
      toast.success("Request sent");
      setForm({ patient_email: "", purpose: "" });
      setOpen(false);
      load();
    } catch (err) { toast.error(err?.response?.data?.detail || "Failed"); }
  };

  const pending = (items || []).filter((c) => c.status === "pending");
  const approved = (items || []).filter((c) => c.status === "approved");

  return (
    <div className="space-y-6" data-testid="doctor-dashboard">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-tag text-emerald-300/90 inline-flex items-center gap-1.5"><Stethoscope className="h-3.5 w-3.5" /> Doctor portal</div>
          <h1 className="font-display text-4xl tracking-tighter mt-2">Patients</h1>
          <p className="text-white/55 mt-2 text-sm">Request access. Once a patient approves, you can view their records and issue e-prescriptions.</p>
        </div>
        <button onClick={() => setOpen(!open)} className="btn-primary" data-testid="doc-request">
          <UserPlus className="h-4 w-4" /> Request access
        </button>
      </div>

      {open && (
        <form onSubmit={request} className="glass-strong rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4 fade-up" data-testid="doc-request-form">
          <label className="block">
            <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">Patient email</span>
            <input type="email" required value={form.patient_email} onChange={(e) => setForm({ ...form, patient_email: e.target.value })}
              className="input-dark" data-testid="doc-req-email" />
          </label>
          <label className="block">
            <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">Purpose</span>
            <input type="text" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              className="input-dark" placeholder="General consultation" data-testid="doc-req-purpose" />
          </label>
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" className="btn-primary" data-testid="doc-req-submit">Send request</button>
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
          </div>
        </form>
      )}

      <Section title="Pending" Icon={Clock} tone="amber" items={pending} loading={items === null} testIdPrefix="pending" />
      <Section title="Active patients" Icon={CheckCircle2} tone="emerald" items={approved} loading={items === null} testIdPrefix="active" />
    </div>
  );
}

function Section({ title, Icon, tone, items, loading, testIdPrefix }) {
  if (loading) {
    return (
      <div>
        <h2 className="font-display text-lg mb-3">{title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 2 }).map((_, i) => <Skeleton key={`dsec-${testIdPrefix}-${i}`} h="5rem" rounded="rounded-xl" />)}
        </div>
      </div>
    );
  }
  if (items.length === 0) return null;
  const toneCls = {
    amber: "text-amber-300 border-amber-400/30 bg-amber-400/10",
    emerald: "text-emerald-300 border-emerald-400/30 bg-emerald-400/10",
  }[tone];
  return (
    <div data-testid={`doc-section-${testIdPrefix}`}>
      <h2 className="font-display text-lg mb-3 flex items-center gap-2"><Icon className="h-4 w-4" /> {title} <span className={`text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full border ${toneCls}`}>{items.length}</span></h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((c) => (
          <div key={c.id} className="glass-card p-5" data-testid={`doc-patient-${c.id}`}>
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center text-[#04111a] font-display font-bold">
                {(c.patient_name || "?").slice(0, 1).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-display text-lg truncate">{c.patient_name}</div>
                <div className="text-xs text-white/55 truncate">{c.patient_email}</div>
                {c.purpose && <div className="text-xs text-white/45 mt-1 truncate">"{c.purpose}"</div>}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-white/55">Requested {new Date(c.requested_at).toLocaleDateString()}</span>
              {c.status === "approved" ? (
                <Link to={`/doctor/patient/${c.patient_user_id}`} className="text-xs text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1" data-testid={`doc-open-${c.patient_user_id}`}>
                  Open chart <ArrowUpRight className="h-3 w-3" />
                </Link>
              ) : (
                <span className="text-xs text-amber-300 inline-flex items-center gap-1"><Clock className="h-3 w-3" /> awaiting patient</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
