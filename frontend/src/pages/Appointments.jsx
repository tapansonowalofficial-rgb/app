import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { CalendarPlus, Trash2, CheckCircle2 } from "lucide-react";

export default function Appointments() {
  const { lang } = useAuth();
  const t = getT(lang);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    doctor_name: "", specialty: "", hospital: "", date_time: "", reason: "", status: "scheduled",
  });

  const load = () => api.get("/appointments").then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    const payload = { ...form, date_time: new Date(form.date_time).toISOString() };
    await api.post("/appointments", payload);
    setOpen(false);
    setForm({ doctor_name: "", specialty: "", hospital: "", date_time: "", reason: "", status: "scheduled" });
    load();
  };

  const updateStatus = async (a, status) => {
    await api.put(`/appointments/${a.id}`, { ...a, status });
    load();
  };
  const remove = async (a) => {
    if (!window.confirm("Delete?")) return;
    await api.delete(`/appointments/${a.id}`);
    load();
  };

  return (
    <div className="space-y-6" data-testid="appointments-page">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="label-tag text-muted-foreground">{t.appointments}</div>
          <h1 className="font-heading text-4xl tracking-tighter mt-1">{t.appointments}</h1>
        </div>
        <button onClick={() => setOpen(!open)} className="px-5 py-2.5 rounded-md bg-forest text-white btn-lift inline-flex items-center gap-2" data-testid="open-apt-form">
          <CalendarPlus className="h-4 w-4" /> {t.addAppointment}
        </button>
      </div>

      {open && (
        <form onSubmit={submit} className="bg-white border border-border rounded-lg p-6 grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="apt-form">
          <F label={t.doctorName} v={form.doctor_name} on={(v) => setForm({ ...form, doctor_name: v })} req tid="apt-doctor" />
          <F label={t.specialty} v={form.specialty} on={(v) => setForm({ ...form, specialty: v })} tid="apt-spec" />
          <F label={t.hospital} v={form.hospital} on={(v) => setForm({ ...form, hospital: v })} tid="apt-hosp" />
          <F label={t.dateTime} v={form.date_time} on={(v) => setForm({ ...form, date_time: v })} type="datetime-local" req tid="apt-dt" />
          <label className="md:col-span-2 block">
            <span className="block text-sm mb-1.5">{t.reason}</span>
            <textarea rows={2} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}
              data-testid="apt-reason" className="w-full px-3 py-2 border border-border rounded-md bg-white" />
          </label>
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" className="px-5 py-2.5 rounded-md bg-forest text-white btn-lift" data-testid="apt-submit">{t.save}</button>
            <button type="button" onClick={() => setOpen(false)} className="px-5 py-2.5 rounded-md border border-border">{t.cancel}</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-border rounded-lg">
        {items.length === 0 ? (
          <div className="p-10 text-center text-muted-foreground" data-testid="apt-empty">{t.noAppointments}</div>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((a) => (
              <li key={a.id} className="p-4 flex flex-wrap items-center gap-3" data-testid={`apt-${a.id}`}>
                <div className="flex-1 min-w-[200px]">
                  <div className="font-medium">{a.doctor_name} <span className="text-muted-foreground font-normal">· {a.specialty || "—"}</span></div>
                  <div className="text-xs text-muted-foreground mt-0.5">{new Date(a.date_time).toLocaleString()} {a.hospital && `· ${a.hospital}`}</div>
                  {a.reason && <div className="text-sm mt-1">{a.reason}</div>}
                </div>
                <span className={`text-xs px-2 py-1 rounded-md ${
                  a.status === "completed" ? "bg-sage text-forest" :
                  a.status === "cancelled" ? "bg-sand text-muted-foreground" : "bg-forest text-white"
                }`}>{t[a.status] || a.status}</span>
                {a.status === "scheduled" && (
                  <button onClick={() => updateStatus(a, "completed")} className="p-2 hover:bg-sand rounded-md" data-testid={`apt-done-${a.id}`}><CheckCircle2 className="h-4 w-4" /></button>
                )}
                <button onClick={() => remove(a)} className="p-2 hover:bg-sand rounded-md text-terracotta" data-testid={`apt-del-${a.id}`}><Trash2 className="h-4 w-4" /></button>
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
      <span className="block text-sm mb-1.5">{label}</span>
      <input type={type} value={v} required={req} onChange={(e) => on(e.target.value)} data-testid={tid}
        className="w-full px-3 py-2 border border-border rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-forest" />
    </label>
  );
}
