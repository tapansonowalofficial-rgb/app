import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { toast } from "sonner";
import { Users, UserPlus, Trash2, Pencil, Save, X, HeartPulse } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import { Skeleton } from "@/components/Skeleton";

const RELATIONS = ["Self", "Spouse", "Parent", "Child", "Sibling", "Other"];

const empty = {
  full_name: "", relation: "Spouse", date_of_birth: "", gender: "", blood_group: "",
  phone: "", allergies: [], conditions: [], medications: [],
  emergency_contact_name: "", emergency_contact_phone: "", notes: "",
};

export default function Family() {
  const { lang } = useAuth();
  const t = getT(lang);
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null); // null | "new" | id
  const [form, setForm] = useState(empty);

  const load = () => api.get("/family/members").then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  const startNew = () => { setForm(empty); setEditing("new"); };
  const startEdit = (m) => {
    setForm({ ...empty, ...m, allergies: m.allergies || [], conditions: m.conditions || [], medications: m.medications || [] });
    setEditing(m.id);
  };
  const close = () => { setEditing(null); setForm(empty); };

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      allergies: Array.isArray(form.allergies) ? form.allergies : (form.allergies || "").split(",").map(s => s.trim()).filter(Boolean),
      conditions: Array.isArray(form.conditions) ? form.conditions : (form.conditions || "").split(",").map(s => s.trim()).filter(Boolean),
      medications: Array.isArray(form.medications) ? form.medications : (form.medications || "").split(",").map(s => s.trim()).filter(Boolean),
    };
    try {
      if (editing === "new") await api.post("/family/members", payload);
      else await api.put(`/family/members/${editing}`, payload);
      toast.success("Saved");
      close();
      load();
    } catch (err) { toast.error(err?.response?.data?.detail || "Failed to save"); }
  };

  const remove = async (m) => {
    if (!window.confirm(`Remove ${m.full_name}?`)) return;
    await api.delete(`/family/members/${m.id}`);
    toast.success("Removed");
    load();
  };

  const setList = (k) => (v) => setForm({ ...form, [k]: v });

  return (
    <div className="space-y-6 max-w-5xl" data-testid="family-page">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-tag text-emerald-300/90 inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> {t.family}</div>
          <h1 className="font-display text-4xl tracking-tighter mt-2">{t.familyTitle}</h1>
          <p className="text-white/55 mt-2 text-sm max-w-xl">Manage parents, spouse, children — every dependent's health under one Health-ID.</p>
        </div>
        {editing === null && (
          <button onClick={startNew} className="btn-primary" data-testid="family-add">
            <UserPlus className="h-4 w-4" /> {t.addMember}
          </button>
        )}
      </div>

      {editing !== null && (
        <form onSubmit={save} className="glass-strong rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4 fade-up" data-testid="family-form">
          <Field label={t.fullName} v={form.full_name} on={(v) => setForm({ ...form, full_name: v })} req tid="fm-name" />
          <Select label={t.relation} v={form.relation} on={(v) => setForm({ ...form, relation: v })} options={RELATIONS} tid="fm-relation" />
          <Field label={t.dob} type="date" v={form.date_of_birth} on={(v) => setForm({ ...form, date_of_birth: v })} tid="fm-dob" />
          <Select label={t.gender} v={form.gender} on={(v) => setForm({ ...form, gender: v })} options={["", "Male", "Female", "Other"]} tid="fm-gender" />
          <Select label={t.bloodGroup} v={form.blood_group} on={(v) => setForm({ ...form, blood_group: v })} options={["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]} tid="fm-blood" />
          <Field label={t.phone} v={form.phone} on={(v) => setForm({ ...form, phone: v })} tid="fm-phone" />
          <Field wide label={t.allergies} v={(form.allergies || []).join(", ")}
            on={(v) => setList("allergies")(v.split(",").map(s => s.trim()).filter(Boolean))} tid="fm-allergies" />
          <Field wide label={t.conditions} v={(form.conditions || []).join(", ")}
            on={(v) => setList("conditions")(v.split(",").map(s => s.trim()).filter(Boolean))} tid="fm-conditions" />
          <Field wide label={t.medications} v={(form.medications || []).join(", ")}
            on={(v) => setList("medications")(v.split(",").map(s => s.trim()).filter(Boolean))} tid="fm-meds" />
          <Field label={t.emergencyName} v={form.emergency_contact_name} on={(v) => setForm({ ...form, emergency_contact_name: v })} tid="fm-ec-name" />
          <Field label={t.emergencyPhone} v={form.emergency_contact_phone} on={(v) => setForm({ ...form, emergency_contact_phone: v })} tid="fm-ec-phone" />
          <label className="md:col-span-2 block">
            <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">{t.notes}</span>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
              data-testid="fm-notes" className="input-dark" />
          </label>
          <div className="md:col-span-2 flex gap-2 mt-2">
            <button type="submit" className="btn-primary" data-testid="fm-save"><Save className="h-4 w-4" /> {t.save}</button>
            <button type="button" onClick={close} className="btn-ghost"><X className="h-4 w-4" /> {t.cancel}</button>
          </div>
        </form>
      )}

      {items === null ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 2 }).map((_, i) => <Skeleton key={`fm-skel-${i}`} h="9rem" rounded="rounded-2xl" />)}
        </div>
      ) : items.length === 0 ? (
        <div data-testid="family-empty">
          <EmptyState Icon={Users} title={t.noFamily} description="Each member gets their own emergency card, allergies and meds — managed from your single login." />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((m) => (
            <div key={m.id} data-testid={`fm-card-${m.id}`} className="glass-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center text-[#04111a] font-display font-bold">
                    {(m.full_name || "?").slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-lg truncate">{m.full_name}</div>
                    <div className="text-xs text-white/55">{m.relation || "—"}{m.date_of_birth && ` · ${m.date_of_birth}`}</div>
                  </div>
                </div>
                <div className="flex">
                  <button onClick={() => startEdit(m)} className="p-2 hover:bg-white/5 rounded-md text-white/70" data-testid={`fm-edit-${m.id}`}><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => remove(m)} className="p-2 hover:bg-white/5 rounded-md text-red-400" data-testid={`fm-del-${m.id}`}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {m.blood_group && <Chip Icon={HeartPulse} text={m.blood_group} tone="red" />}
                {(m.allergies || []).slice(0, 3).map((a) => <Chip key={a} text={a} tone="amber" />)}
                {(m.conditions || []).slice(0, 2).map((c) => <Chip key={c} text={c} tone="cyan" />)}
              </div>
              {m.emergency_contact_phone && (
                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                  <div className="text-white/55">ICE: <span className="text-white/80">{m.emergency_contact_name || "—"}</span></div>
                  <a href={`tel:${m.emergency_contact_phone}`} className="text-emerald-300 hover:text-emerald-200" data-testid={`fm-call-${m.id}`}>{m.emergency_contact_phone}</a>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Field({ label, v, on, type = "text", req, wide, tid }) {
  return (
    <label className={`block ${wide ? "md:col-span-2" : ""}`}>
      <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">{label}</span>
      <input type={type} value={v ?? ""} required={req} onChange={(e) => on(e.target.value)} data-testid={tid} className="input-dark" />
    </label>
  );
}
function Select({ label, v, on, options, tid }) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">{label}</span>
      <select value={v || ""} onChange={(e) => on(e.target.value)} data-testid={tid} className="input-dark">
        {options.map((o) => <option key={o} value={o} className="bg-[#0a1020]">{o || "—"}</option>)}
      </select>
    </label>
  );
}
function Chip({ Icon, text, tone }) {
  const map = {
    red: "bg-red-500/15 text-red-200 border-red-400/30",
    amber: "bg-amber-500/15 text-amber-200 border-amber-400/30",
    cyan: "bg-cyan-500/15 text-cyan-200 border-cyan-400/30",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] ${map[tone]}`}>
      {Icon && <Icon className="h-3 w-3" />}{text}
    </span>
  );
}
