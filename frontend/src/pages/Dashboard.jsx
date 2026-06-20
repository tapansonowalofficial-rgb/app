import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { useNavigate } from "react-router-dom";
import {
  FileLock2, Calendar, Bot, User, UploadCloud, MessageSquarePlus, CalendarPlus,
  Activity, ShieldCheck, ArrowUpRight, Sparkles
} from "lucide-react";

export default function Dashboard() {
  const { user, lang } = useAuth();
  const t = getT(lang);
  const nav = useNavigate();
  const [stats, setStats] = useState(null);
  const [appts, setAppts] = useState([]);
  const [records, setRecords] = useState([]);

  useEffect(() => {
    Promise.all([api.get("/dashboard/stats"), api.get("/appointments"), api.get("/records")])
      .then(([s, a, r]) => { setStats(s.data); setAppts(a.data); setRecords(r.data); })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-8" data-testid="dashboard">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label-tag text-emerald-300/90">{t.dashboard}</div>
          <h1 className="font-display text-4xl md:text-5xl tracking-tighter mt-2">
            {t.welcome}, <span className="text-gradient">{user?.full_name?.split(" ")[0]}</span>
          </h1>
          <p className="text-white/55 mt-2 text-sm">Your command center for everything healthcare.</p>
        </div>
        <div className="glass rounded-xl p-3 flex items-center gap-3 max-w-sm">
          <div className="h-10 w-10 rounded-lg bg-emerald-500/15 border border-emerald-400/30 grid place-items-center">
            <ShieldCheck className="h-5 w-5 text-emerald-300" />
          </div>
          <div className="text-xs text-white/65 leading-relaxed">All systems secure · DPDP-aligned encryption active</div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard tid="stat-completeness" Icon={User} k={t.profileCompleteness} v={`${stats?.profile_completeness ?? 0}%`} tone="emerald" />
        <StatCard tid="stat-records" Icon={FileLock2} k={t.totalRecords} v={stats?.records ?? 0} tone="cyan" />
        <StatCard tid="stat-upcoming" Icon={Calendar} k={t.upcoming} v={stats?.upcoming_appointments ?? 0} tone="blue" />
        <StatCard tid="stat-ai" Icon={Bot} k={t.aiMessages} v={stats?.ai_messages ?? 0} tone="emerald" />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ActionCard tid="qa-upload" onClick={() => nav("/app/records")} title={t.uploadRecord} sub="Add labs, imaging, prescriptions" Icon={UploadCloud} tone="emerald" />
        <ActionCard tid="qa-ai" onClick={() => nav("/app/assistant")} title={t.askAI} sub="Decode any report in your language" Icon={MessageSquarePlus} tone="cyan" />
        <ActionCard tid="qa-apt" onClick={() => nav("/app/appointments")} title={t.addAppointment} sub="Track upcoming consultations" Icon={CalendarPlus} tone="blue" />
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title={t.upcoming} Icon={Calendar} onSeeAll={() => nav("/app/appointments")} testid="see-all-apt">
          {appts.length === 0 ? (
            <Empty label={t.noAppointments} />
          ) : (
            <ul className="divide-y divide-white/5">
              {appts.slice(0, 4).map((a) => (
                <li key={a.id} className="py-3">
                  <div className="text-sm">{a.doctor_name} <span className="text-white/45 font-normal">· {a.specialty || "—"}</span></div>
                  <div className="text-xs text-white/45 mt-0.5">{new Date(a.date_time).toLocaleString()} {a.hospital && `· ${a.hospital}`}</div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={t.records} Icon={FileLock2} onSeeAll={() => nav("/app/records")} testid="see-all-records">
          {records.length === 0 ? (
            <Empty label={t.noRecords} />
          ) : (
            <ul className="divide-y divide-white/5">
              {records.slice(0, 4).map((r) => (
                <li key={r.id} className="py-3">
                  <div className="text-sm">{r.title}</div>
                  <div className="text-xs text-white/45 mt-0.5 capitalize">{r.category.replace("_", " ")} · {new Date(r.created_at).toLocaleDateString()}</div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* AI nudge */}
      <div className="glass-strong rounded-2xl p-6 md:p-7 flex flex-wrap items-center gap-5">
        <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-emerald-400/30 to-cyan-400/20 border border-emerald-400/30 grid place-items-center">
          <Sparkles className="h-6 w-6 text-emerald-300" />
        </div>
        <div className="flex-1 min-w-[200px]">
          <div className="font-display text-lg">Try the AI Health Assistant</div>
          <div className="text-sm text-white/55">Ask it to explain a recent report or simplify a prescription — in your chosen language.</div>
        </div>
        <button onClick={() => nav("/app/assistant")} className="btn-primary" data-testid="ai-nudge"><Activity className="h-4 w-4" /> Open assistant</button>
      </div>
    </div>
  );
}

function StatCard({ Icon, k, v, tone, tid }) {
  const map = {
    emerald: ["text-emerald-300", "border-emerald-400/20", "from-emerald-500/15"],
    cyan: ["text-cyan-300", "border-cyan-400/20", "from-cyan-500/15"],
    blue: ["text-blue-300", "border-blue-400/20", "from-blue-500/15"],
  }[tone];
  return (
    <div data-testid={tid} className={`relative rounded-2xl border ${map[1]} bg-gradient-to-br ${map[2]} to-transparent p-5`}>
      <div className="flex items-center justify-between">
        <div className="label-tag">{k}</div>
        <Icon className={`h-4 w-4 ${map[0]}`} strokeWidth={1.6} />
      </div>
      <div className="font-display text-3xl mt-3">{v}</div>
    </div>
  );
}

function ActionCard({ Icon, title, sub, onClick, tone, tid }) {
  const map = {
    emerald: "from-emerald-500/15 border-emerald-400/25 text-emerald-300",
    cyan: "from-cyan-500/15 border-cyan-400/25 text-cyan-300",
    blue: "from-blue-500/15 border-blue-400/25 text-blue-300",
  }[tone];
  return (
    <button onClick={onClick} data-testid={tid}
      className={`group text-left rounded-2xl border ${map.split(" ")[1]} bg-gradient-to-br ${map.split(" ")[0]} to-transparent p-5 transition-all hover:-translate-y-0.5 hover:shadow-[0_20px_50px_-20px_rgba(16,185,129,0.35)]`}>
      <div className="flex items-center justify-between">
        <Icon className={`h-6 w-6 ${map.split(" ")[2]}`} strokeWidth={1.6} />
        <ArrowUpRight className="h-4 w-4 text-white/40 group-hover:text-white transition" />
      </div>
      <div className="font-display text-lg mt-4">{title}</div>
      <div className="text-sm text-white/55 mt-0.5">{sub}</div>
    </button>
  );
}

function Panel({ title, Icon, onSeeAll, testid, children }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2"><Icon className="h-4 w-4 text-white/60" /><h2 className="font-display text-lg">{title}</h2></div>
        <button onClick={onSeeAll} data-testid={testid} className="text-xs text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1">View all <ArrowUpRight className="h-3 w-3" /></button>
      </div>
      {children}
    </div>
  );
}

function Empty({ label }) {
  return <div className="py-8 text-center text-sm text-white/45">{label}</div>;
}
