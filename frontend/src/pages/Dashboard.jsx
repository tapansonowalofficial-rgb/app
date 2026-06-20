import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { Link, useNavigate } from "react-router-dom";
import {
  FileLock2, Calendar, Bot, User, UploadCloud, MessageSquarePlus, CalendarPlus,
  Activity, ShieldCheck, ArrowUpRight, History, Fingerprint, Heart
} from "lucide-react";
import VitalsRing from "@/components/VitalsRing";
import HealthBrain from "@/components/HealthBrain";
import EmergencyWidget from "@/components/EmergencyWidget";
import MedicationWidget from "@/components/MedicationWidget";
import HealthTimeline from "@/components/HealthTimeline";
import { Skeleton } from "@/components/Skeleton";
import OnboardingModal from "@/components/OnboardingModal";

export default function Dashboard() {
  const { user, lang } = useAuth();
  const t = getT(lang);
  const nav = useNavigate();
  const [stats, setStats] = useState(null);
  const [appts, setAppts] = useState(null);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    Promise.all([api.get("/dashboard/stats"), api.get("/appointments"), api.get("/profile")])
      .then(([s, a, p]) => { setStats(s.data); setAppts(a.data); setProfile(p.data || {}); })
      .catch(() => { setAppts([]); setProfile({}); });
  }, []);

  const completeness = stats?.profile_completeness ?? 0;
  const nextAppt = (appts || []).find((a) => new Date(a.date_time) > new Date() && a.status !== "cancelled");

  return (
    <div className="space-y-6" data-testid="dashboard">
      <OnboardingModal user={user} />

      {/* HERO STRIP — greeting + identity card + vitals ring */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 glass-strong rounded-2xl p-6 md:p-8 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
          <div className="relative">
            <div className="label-tag text-emerald-300/90 inline-flex items-center gap-1.5">
              <Fingerprint className="h-3 w-3" /> Digital Health Identity
            </div>
            <h1 className="font-display text-4xl md:text-5xl tracking-tighter mt-2 leading-[1.05]">
              {t.welcome}, <span className="text-gradient">{user?.full_name?.split(" ")[0] || "Friend"}</span>
            </h1>
            <p className="text-white/55 mt-3 max-w-md text-sm">
              Your command center for everything healthcare. All systems secure, all data yours.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Pill Icon={ShieldCheck} text="End-to-end secured" tone="emerald" />
              <Pill Icon={Activity} text={`${stats?.records ?? 0} records`} tone="cyan" />
              <Pill Icon={Bot} text="GPT-5.2 brain" tone="blue" />
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={() => nav("/app/records")} className="btn-primary text-sm" data-testid="hero-upload"><UploadCloud className="h-4 w-4" /> {t.uploadRecord}</button>
              <button onClick={() => nav("/app/assistant")} className="btn-ghost text-sm" data-testid="hero-ai"><MessageSquarePlus className="h-4 w-4" /> {t.askAI}</button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 glass-strong rounded-2xl p-6 grid place-items-center relative overflow-hidden">
          <div className="absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-cyan-400/15 blur-3xl pointer-events-none" />
          <div className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-blue-400/15 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col items-center text-center float-card">
            {stats === null ? <Skeleton w={220} h={220} rounded="rounded-full" /> :
              <VitalsRing profile={completeness} records={stats?.records ?? 0} ai={stats?.ai_messages ?? 0} />}
            <div className="mt-4 grid grid-cols-3 gap-3 w-full max-w-xs">
              <Mini k="Records" v={stats?.records ?? "—"} tone="cyan" />
              <Mini k="Visits" v={stats?.upcoming_appointments ?? "—"} tone="blue" />
              <Mini k="AI chats" v={stats?.ai_messages ?? "—"} tone="emerald" />
            </div>
          </div>
        </div>
      </section>

      {/* QUICK ACTIONS */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Action onClick={() => nav("/app/records")} Icon={UploadCloud} title={t.uploadRecord} sub="Lab, Rx, imaging" tone="emerald" tid="qa-upload" />
        <Action onClick={() => nav("/app/assistant")} Icon={MessageSquarePlus} title={t.askAI} sub="Decode any report" tone="cyan" tid="qa-ai" />
        <Action onClick={() => nav("/app/appointments")} Icon={CalendarPlus} title={t.addAppointment} sub="Track every visit" tone="blue" tid="qa-apt" />
        <Action onClick={() => nav("/app/profile")} Icon={User} title="Update profile" sub={`${completeness}% complete`} tone="emerald" tid="qa-profile" />
      </section>

      {/* AI HEALTH BRAIN */}
      <HealthBrain messageCount={stats?.ai_messages ?? 0} />

      {/* TWO-COL: Timeline + side widgets */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-emerald-300" />
              <h2 className="font-display text-lg">Health Timeline</h2>
            </div>
            <Link to="/app/timeline" className="text-xs text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1" data-testid="see-timeline">View all <ArrowUpRight className="h-3 w-3" /></Link>
          </div>
          <HealthTimeline limit={5} />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <EmergencyWidget profile={profile || {}} />
          <MedicationWidget profile={profile || {}} />
          <NextVisitCard appt={nextAppt} loading={appts === null} t={t} />
        </div>
      </section>
    </div>
  );
}

/* ──────── helpers ──────── */
function Pill({ Icon, text, tone }) {
  const map = {
    emerald: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
    cyan: "bg-cyan-500/15 text-cyan-300 border-cyan-400/30",
    blue: "bg-blue-500/15 text-blue-300 border-blue-400/30",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] ${map[tone]}`}>
      <Icon className="h-3 w-3" strokeWidth={1.8} /> {text}
    </span>
  );
}

function Mini({ k, v, tone }) {
  const map = {
    emerald: "text-emerald-300",
    cyan: "text-cyan-300",
    blue: "text-blue-300",
  };
  return (
    <div className="rounded-lg bg-white/[0.04] border border-white/5 p-2.5">
      <div className="label-tag">{k}</div>
      <div className={`font-display text-lg mt-0.5 ${map[tone]}`}>{v}</div>
    </div>
  );
}

function Action({ Icon, title, sub, tone, onClick, tid }) {
  const map = {
    emerald: "from-emerald-500/15 border-emerald-400/25 text-emerald-300",
    cyan: "from-cyan-500/15 border-cyan-400/25 text-cyan-300",
    blue: "from-blue-500/15 border-blue-400/25 text-blue-300",
  }[tone];
  return (
    <button onClick={onClick} data-testid={tid}
      aria-label={title}
      className={`group text-left rounded-2xl border ${map.split(" ")[1]} bg-gradient-to-br ${map.split(" ")[0]} to-transparent p-4 transition-all hover:-translate-y-0.5 hover:shadow-[0_20px_50px_-20px_rgba(16,185,129,0.35)] focus:outline-none`}>
      <div className="flex items-center justify-between">
        <Icon className={`h-5 w-5 ${map.split(" ")[2]}`} strokeWidth={1.6} />
        <ArrowUpRight className="h-3.5 w-3.5 text-white/40 group-hover:text-white transition" />
      </div>
      <div className="font-display text-base mt-3">{title}</div>
      <div className="text-xs text-white/50 mt-0.5">{sub}</div>
    </button>
  );
}

function NextVisitCard({ appt, loading, t }) {
  return (
    <div className="rounded-2xl border border-blue-400/25 bg-gradient-to-br from-blue-500/[0.08] to-transparent p-5 relative overflow-hidden">
      <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-blue-500/20 blur-3xl pointer-events-none" />
      <div className="relative">
        <div className="flex items-center justify-between gap-2">
          <div className="label-tag text-blue-300/90 inline-flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Next visit</div>
          <Link to="/app/appointments" className="text-[10px] uppercase tracking-widest text-blue-300/80 hover:text-blue-200" data-testid="nv-link">Open</Link>
        </div>
        {loading ? (
          <div className="mt-3"><Skeleton h="0.9rem" className="w-2/3" /></div>
        ) : appt ? (
          <>
            <div className="font-display text-lg mt-2">{appt.doctor_name}</div>
            <div className="text-xs text-white/55 mt-1">{appt.specialty || "Consultation"} {appt.hospital && `· ${appt.hospital}`}</div>
            <div className="mt-3 inline-flex items-center gap-2 text-sm text-blue-200">
              <Heart className="h-3.5 w-3.5" /> {new Date(appt.date_time).toLocaleString()}
            </div>
          </>
        ) : (
          <div className="text-sm text-white/55 mt-2">{t.noAppointments}</div>
        )}
      </div>
    </div>
  );
}
