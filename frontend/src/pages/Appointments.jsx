import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { CalendarPlus, Trash2, CheckCircle2, Calendar as CalIcon } from "lucide-react";
import { toast } from "sonner";
import EmptyState from "@/components/EmptyState";
import { Skeleton } from "@/components/Skeleton";
import { useMember } from "@/context/MemberContext";

export default function Appointments() {
  const { lang } = useAuth();
  const t = getT(lang);
  const { active } = useMember();
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ doctor_name: "", specialty: "", hospital: "", date_time: "", reason: "", status: "scheduled" });

  const load = useCallback(() => api.get("/appointments", { params: { member_id: active === "self" ? "self" : active } }).then((r) => setItems(r.data)), [active]);
  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, date_time: new Date(form.date_time).toISOString() };
      if (active && active !== "self") payload.member_id = active;
      await api.post("/appointments", payload);
      setOpen(false);
      setForm({ doctor_name: "", specialty: "", hospital: "", date_time: "", reason: "", status: "scheduled" });
      toast.success("Appointment added");
      load();
    } catch { toast.error("Failed to add appointment"); }
  };

  const updateStatus = async (a, status) => { await api.put(`/appointments/${a.id}`, { ...a, status }); load(); toast.success("Updated"); };
  const remove = async (a) => { if (!window.confirm("Delete?")) return; await api.delete(`/appointments/${a.id}`); load(); toast.success("Deleted"); };

  return (
    <div className="space-y-6" data-testid="appointments-page">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-tag text-emerald-300/90">{t.appointments}</div>
          <h1 className="font-display text-4xl tracking-tighter mt-2">{t.appointments}</h1>
          <p className="text-white/55 mt-2 text-sm">Track every consultation. Prepare with AI before each visit.</p>
        </div>
        <button onClick={() => setOpen(!open)} className="btn-primary" data-testid="open-apt-form"><CalendarPlus className="h-4 w-4" /> {t.addAppointment}</button>
      </div>

      {open && (
        <form onSubmit={submit} className="glass rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4 fade-up" data-testid="apt-form">
          <F label={t.doctorName} v={form.doctor_name} on={(v) => setForm({ ...form, doctor_name: v })} req tid="apt-doctor" />
          <F label={t.specialty} v={form.specialty} on={(v) => setForm({ ...form, specialty: v })} tid="apt-spec" />
          <F label={t.hospital} v={form.hospital} on={(v) => setForm({ ...form, hospital: v })} tid="apt-hosp" />
          <F label={t.dateTime} v={form.date_time} on={(v) => setForm({ ...form, date_time: v })} type="datetime-local" req tid="apt-dt" />
          <label className="md:col-span-2 block">
            <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">{t.reason}</span>
            <textarea rows={2} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} data-testid="apt-reason" className="input-dark" />
          </label>
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" className="btn-primary" data-testid="apt-submit">{t.save}</button>
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">{t.cancel}</button>
          </div>
        </form>
      )}

      <div className="glass rounded-2xl">
        {items === null ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={`apt-skel-${i}`} h="3.5rem" rounded="rounded-xl" />)}
          </div>
        ) : items.length === 0 ? (
          <div data-testid="apt-empty">
            <EmptyState Icon={CalIcon} title={t.noAppointments}
              description="Add your upcoming consultations. Health-ID will help you prepare with AI before each visit." />
          </div>
        ) : (
          <ul className="divide-y divide-white/5">
            {items.map((a) => (
              <li key={a.id} className="p-4 flex flex-wrap items-center gap-3" data-testid={`apt-${a.id}`}>
                <div className="flex-1 min-w-[200px]">
                  <div className="text-sm">{a.doctor_name} <span className="text-white/45 font-normal">· {a.specialty || "—"}</span></div>
                  <div className="text-xs text-white/45 mt-0.5">{new Date(a.date_time).toLocaleString()} {a.hospital && `· ${a.hospital}`}</div>
                  {a.reason && <div className="text-sm mt-1 text-white/75">{a.reason}</div>}
                </div>
                <span className={`text-[10px] uppercase tracking-widest px-2 py-1 rounded-full border ${
                  a.status === "completed" ? "bg-emerald-400/15 text-emerald-300 border-emerald-400/30" :
                  a.status === "cancelled" ? "bg-white/5 text-white/45 border-white/10" :
                  "bg-cyan-400/15 text-cyan-300 border-cyan-400/30"
                }`}>{t[a.status] || a.status}</span>
                {a.status === "scheduled" && (
                  <button onClick={() => updateStatus(a, "completed")} className="p-2 hover:bg-white/5 rounded-md text-emerald-300" data-testid={`apt-done-${a.id}`}><CheckCircle2 className="h-4 w-4" /></button>
                )}
                <button onClick={() => remove(a)} className="p-2 hover:bg-white/5 rounded-md text-red-400" data-testid={`apt-del-${a.id}`}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function F({ label, v, on, type = "text", req, tid }) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">{label}</span>
      <input type={type} value={v} required={req} onChange={(e) => on(e.target.value)} data-testid={tid} className="input-dark" />
    </label>
  );
}
