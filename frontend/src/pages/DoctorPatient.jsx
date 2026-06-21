import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { ArrowLeft, FileText, Pill, Plus, X, CheckCircle2, ShieldAlert, Calendar } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";

export default function DoctorPatient() {
  const { patientId } = useParams();
  const [data, setData] = useState(null);
  const [members, setMembers] = useState([]);
  const [open, setOpen] = useState(false);
  const [rx, setRx] = useState({ diagnosis: "", medications: "", advice: "", follow_up: "", member_id: "self" });
  const [saving, setSaving] = useState(false);

  const load = () => api.get(`/doctor/patient/${patientId}`).then((r) => setData(r.data));
  useEffect(() => {
    load();
    api.get(`/doctor/patient/${patientId}/members`).then((r) => setMembers(r.data)).catch(() => {});
  }, [patientId]);  // eslint-disable-line

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const meds = rx.medications.split("\n").map((s) => s.trim()).filter(Boolean);
      if (meds.length === 0) { toast.error("Add at least one medication"); setSaving(false); return; }
      await api.post("/doctor/prescriptions", {
        patient_user_id: patientId,
        medications: meds,
        diagnosis: rx.diagnosis, advice: rx.advice, follow_up: rx.follow_up,
        member_id: rx.member_id === "self" ? null : rx.member_id,
      });
      toast.success("Prescription saved to patient vault");
      setOpen(false);
      setRx({ diagnosis: "", medications: "", advice: "", follow_up: "", member_id: "self" });
      load();
    } catch (err) { toast.error(err?.response?.data?.detail || "Failed"); }
    finally { setSaving(false); }
  };

  if (!data) {
    return <div className="space-y-3 max-w-4xl"><Skeleton h="3rem" /><Skeleton h="6rem" /><Skeleton h="12rem" /></div>;
  }
  const { patient, profile, records, appointments } = data;

  return (
    <div className="space-y-6 max-w-5xl" data-testid="doctor-patient-page">
      <Link to="/doctor" className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white" data-testid="doc-back">
        <ArrowLeft className="h-4 w-4" /> Patients
      </Link>

      <div className="glass-strong rounded-2xl p-6 flex flex-wrap items-center gap-4">
        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center text-[#04111a] font-display font-bold text-xl">
          {(patient.full_name || "?").slice(0, 1).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-display text-3xl tracking-tighter">{patient.full_name}</h1>
          <div className="text-sm text-white/55">{patient.email}</div>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary" data-testid="doc-new-rx"><Plus className="h-4 w-4" /> e-Prescription</button>
      </div>

      {/* Emergency + key vitals */}
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-3">
          <ShieldAlert className="h-4 w-4 text-red-300" />
          <h2 className="font-display text-lg">Clinical snapshot</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <Pair k="Blood" v={profile.blood_group || "—"} />
          <Pair k="DOB" v={profile.date_of_birth || "—"} />
          <Pair k="Sex" v={profile.gender || "—"} />
          <Pair k="Phone" v={profile.phone || "—"} />
        </div>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <Chips k="Allergies" v={profile.allergies} tone="red" />
          <Chips k="Conditions" v={profile.conditions} tone="amber" />
          <Chips k="Medications" v={profile.medications} tone="cyan" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3"><FileText className="h-4 w-4 text-cyan-300" /><h2 className="font-display text-lg">Records ({records.length})</h2></div>
          {records.length === 0 ? (
            <div className="py-6 text-center text-sm text-white/45">No records uploaded yet.</div>
          ) : (
            <ul className="divide-y divide-white/5">
              {records.slice(0, 10).map((r) => (
                <li key={r.id} className="py-3" data-testid={`doc-rec-${r.id}`}>
                  <div className="text-sm">{r.title}</div>
                  <div className="text-xs text-white/45 mt-0.5 capitalize">{r.category.replace("_", " ")} · {new Date(r.created_at).toLocaleDateString()}{r.issued_by_doctor_name ? ` · Issued by Dr. ${r.issued_by_doctor_name}` : ""}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="lg:col-span-5 glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3"><Calendar className="h-4 w-4 text-blue-300" /><h2 className="font-display text-lg">Visits</h2></div>
          {appointments.length === 0 ? (
            <div className="py-6 text-center text-sm text-white/45">No appointments.</div>
          ) : (
            <ul className="divide-y divide-white/5">
              {appointments.slice(0, 6).map((a) => (
                <li key={a.id} className="py-3">
                  <div className="text-sm">{a.doctor_name}</div>
                  <div className="text-xs text-white/45 mt-0.5">{new Date(a.date_time).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" data-testid="rx-dialog">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setOpen(false)} />
          <form onSubmit={submit} className="relative w-full max-w-lg glass-strong rounded-2xl p-6 space-y-4 fade-up">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2"><Pill className="h-5 w-5 text-emerald-300" /><h2 className="font-display text-xl">New e-Prescription</h2></div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" data-testid="rx-close"><X className="h-5 w-5 text-white/55" /></button>
            </div>
            <Field label="Diagnosis" v={rx.diagnosis} on={(v) => setRx({ ...rx, diagnosis: v })} tid="rx-diagnosis" />
            <label className="block">
              <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">For</span>
              <select value={rx.member_id} onChange={(e) => setRx({ ...rx, member_id: e.target.value })}
                data-testid="rx-member" className="input-dark">
                <option value="self" className="bg-[#0a1020]">{data.patient.full_name} (self)</option>
                {members.map((m) => <option key={m.id} value={m.id} className="bg-[#0a1020]">{m.full_name} · {m.relation || "Family"}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">Medications (one per line)</span>
              <textarea rows={4} required value={rx.medications} onChange={(e) => setRx({ ...rx, medications: e.target.value })}
                placeholder={"Metformin 500mg BD\nAtorvastatin 10mg HS"}
                className="input-dark" data-testid="rx-meds" />
            </label>
            <Field label="Advice" v={rx.advice} on={(v) => setRx({ ...rx, advice: v })} tid="rx-advice" />
            <Field label="Follow-up" v={rx.follow_up} on={(v) => setRx({ ...rx, follow_up: v })} tid="rx-followup" />
            <button type="submit" disabled={saving} className="btn-primary w-full justify-center disabled:opacity-50" data-testid="rx-submit">
              <CheckCircle2 className="h-4 w-4" /> {saving ? "…" : "Save to patient vault"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function Pair({ k, v }) {
  return (
    <div>
      <div className="label-tag">{k}</div>
      <div className="font-display text-base mt-1">{v}</div>
    </div>
  );
}
function Chips({ k, v, tone }) {
  const arr = Array.isArray(v) ? v : [];
  const map = {
    red: "bg-red-500/15 text-red-200 border-red-400/30",
    amber: "bg-amber-500/15 text-amber-200 border-amber-400/30",
    cyan: "bg-cyan-500/15 text-cyan-200 border-cyan-400/30",
  };
  return (
    <div>
      <div className="label-tag">{k}</div>
      <div className="mt-1.5">
        {arr.length ? arr.map((x) => (
          <span key={x} className={`inline-block px-2 py-0.5 rounded-full mr-1 mb-1 text-[11px] border ${map[tone]}`}>{x}</span>
        )) : <span className="text-white/40 text-xs">—</span>}
      </div>
    </div>
  );
}
function Field({ label, v, on, tid }) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">{label}</span>
      <input value={v} onChange={(e) => on(e.target.value)} data-testid={tid} className="input-dark" />
    </label>
  );
}
