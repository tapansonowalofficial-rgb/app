import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { useNavigate } from "react-router-dom";
import { FileLock2, Calendar, Bot, User, UploadCloud, MessageSquarePlus, CalendarPlus } from "lucide-react";

export default function Dashboard() {
  const { user, lang } = useAuth();
  const t = getT(lang);
  const nav = useNavigate();
  const [stats, setStats] = useState(null);
  const [appts, setAppts] = useState([]);
  const [records, setRecords] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get("/dashboard/stats"),
      api.get("/appointments"),
      api.get("/records"),
    ]).then(([s, a, r]) => {
      setStats(s.data);
      setAppts(a.data);
      setRecords(r.data);
    }).catch(() => {});
  }, []);

  const stat = (label, value, Icon, tid) => (
    <div className="bg-white rounded-lg border border-border p-5 fade-up" data-testid={tid}>
      <div className="flex items-center justify-between">
        <div className="label-tag text-muted-foreground">{label}</div>
        <Icon className="h-4 w-4 text-forest" strokeWidth={1.5} />
      </div>
      <div className="font-heading text-3xl tracking-tight mt-3">{value}</div>
    </div>
  );

  return (
    <div className="space-y-8" data-testid="dashboard">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="label-tag text-muted-foreground">{t.dashboard}</div>
          <h1 className="font-heading text-4xl tracking-tighter mt-1">{t.welcome}, {user?.full_name?.split(" ")[0]}</h1>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stat(t.profileCompleteness, `${stats?.profile_completeness ?? 0}%`, User, "stat-completeness")}
        {stat(t.totalRecords, stats?.records ?? 0, FileLock2, "stat-records")}
        {stat(t.upcoming, stats?.upcoming_appointments ?? 0, Calendar, "stat-upcoming")}
        {stat(t.aiMessages, stats?.ai_messages ?? 0, Bot, "stat-ai")}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ActionCard onClick={() => nav("/app/records")} title={t.uploadRecord} Icon={UploadCloud} tid="qa-upload" />
        <ActionCard onClick={() => nav("/app/assistant")} title={t.askAI} Icon={MessageSquarePlus} tid="qa-ai" />
        <ActionCard onClick={() => nav("/app/appointments")} title={t.addAppointment} Icon={CalendarPlus} tid="qa-apt" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-border rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-xl tracking-tight">{t.upcoming}</h2>
            <button onClick={() => nav("/app/appointments")} className="text-sm text-forest" data-testid="see-all-apt">→</button>
          </div>
          {appts.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.noAppointments}</p>
          ) : (
            <ul className="divide-y divide-border">
              {appts.slice(0, 4).map((a) => (
                <li key={a.id} className="py-3">
                  <div className="font-medium">{a.doctor_name} <span className="text-muted-foreground font-normal">· {a.specialty || "—"}</span></div>
                  <div className="text-xs text-muted-foreground mt-0.5">{new Date(a.date_time).toLocaleString()} {a.hospital && `· ${a.hospital}`}</div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-border rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-xl tracking-tight">{t.records}</h2>
            <button onClick={() => nav("/app/records")} className="text-sm text-forest" data-testid="see-all-records">→</button>
          </div>
          {records.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.noRecords}</p>
          ) : (
            <ul className="divide-y divide-border">
              {records.slice(0, 4).map((r) => (
                <li key={r.id} className="py-3">
                  <div className="font-medium">{r.title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{r.category} · {new Date(r.created_at).toLocaleDateString()}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function ActionCard({ title, Icon, onClick, tid }) {
  return (
    <button onClick={onClick} data-testid={tid}
      className="bg-sage/30 hover:bg-sage/50 border border-border rounded-lg p-5 text-left btn-lift transition-all">
      <Icon className="h-6 w-6 text-forest mb-3" strokeWidth={1.5} />
      <div className="font-heading text-lg tracking-tight">{title}</div>
    </button>
  );
}
