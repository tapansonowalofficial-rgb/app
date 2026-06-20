import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { getT, LANGUAGES } from "@/i18n";
import HealthIdCard3D from "@/components/HealthIdCard3D";
import FxBackground from "@/components/FxBackground";
import {
  Bot, FileLock2, QrCode, BellRing, Stethoscope, Users, CalendarDays, Languages, ShieldCheck, History,
  ArrowRight, Sparkles, ShieldAlert, Lock, KeyRound, ScrollText, Fingerprint, FileText, Image as ImageIcon,
  CheckCircle2, Globe2, AlertTriangle, Activity, HeartPulse, Brain, Pill, Eye
} from "lucide-react";

export default function Landing() {
  const { lang, changeLang, user } = useAuth();
  const t = getT(lang);
  const nav = useNavigate();

  return (
    <div className="relative min-h-screen text-white overflow-x-hidden">
      <Nav lang={lang} changeLang={changeLang} user={user} t={t} nav={nav} />

      {/* 1. HERO */}
      <section className="relative pt-24 pb-28">
        <FxBackground />
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 fade-up">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs tracking-wider uppercase text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" /> India · Privacy-first · AI-assisted
            </div>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl mt-6 leading-[1.02] tracking-tighter">
              Your Complete <span className="text-gradient">Digital Health Identity</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/70 leading-relaxed">
              Securely store medical records, understand health reports with AI, manage appointments, and protect your family's healthcare journey through one intelligent platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => nav(user ? "/app" : "/signup")} data-testid="hero-create-health-id" className="btn-primary">
                {user ? "Open Dashboard" : "Create Health-ID"} <ArrowRight className="h-4 w-4" />
              </button>
              <button onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })} data-testid="hero-explore" className="btn-ghost">
                Explore Features
              </button>
            </div>
            <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl">
              {[
                { v: "256-bit", k: "Encryption" },
                { v: "7", k: "Languages" },
                { v: "GPT-5.2", k: "AI engine" },
                { v: "24/7", k: "Access" },
              ].map((x) => (
                <div key={x.k} className="glass rounded-xl p-3">
                  <div className="font-display text-xl">{x.v}</div>
                  <div className="text-[11px] uppercase tracking-widest text-white/50">{x.k}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-5 flex justify-center lg:justify-end fade-up" style={{ animationDelay: "150ms" }}>
            <HealthIdCard3D name={user?.full_name || "Asha Sharma"} />
          </div>
        </div>
      </section>

      {/* 2. 3D HEALTH-ID CARD CONTEXT STRIP */}
      <section className="relative py-10">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="glass-strong rounded-2xl p-6 md:p-8 grid grid-cols-2 md:grid-cols-5 gap-6">
            {[
              { Icon: Fingerprint, k: "Unified profile", v: "One identity, every clinic" },
              { Icon: QrCode, k: "Emergency QR", v: "Scannable without login" },
              { Icon: FileLock2, k: "Vault", v: "Records & imaging" },
              { Icon: Brain, k: "AI insights", v: "Reports decoded" },
              { Icon: ShieldCheck, k: "Privacy", v: "You own your data" },
            ].map(({ Icon, k, v }) => (
              <div key={k} className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-emerald-500/10 border border-emerald-400/30 grid place-items-center">
                  <Icon className="h-5 w-5 text-emerald-300" strokeWidth={1.6} />
                </div>
                <div>
                  <div className="font-display text-sm text-white">{k}</div>
                  <div className="text-xs text-white/55">{v}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FEATURE GRID */}
      <section id="features" className="relative py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <SectionHead eyebrow="Capabilities" title={<>Built for every <span className="text-gradient">healthcare moment</span></>}
            sub="Ten focused tools, one identity. Designed for India — ready for the world." />
          <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { Icon: Bot, k: "AI Health Assistant", v: "Decode reports & prescriptions instantly.", c: "emerald" },
              { Icon: FileLock2, k: "Medical Records Vault", v: "Upload, sort, search every report.", c: "cyan" },
              { Icon: QrCode, k: "Emergency Health QR", v: "Critical info, scannable in seconds.", c: "blue" },
              { Icon: Pill, k: "Medication Reminders", v: "Never miss a dose. Smart timing.", c: "emerald" },
              { Icon: Stethoscope, k: "Doctor Access", v: "Share records with consent, revoke anytime.", c: "cyan" },
              { Icon: Users, k: "Family Health", v: "Manage dependents under one account.", c: "blue" },
              { Icon: CalendarDays, k: "Appointments", v: "Track visits & visit prep.", c: "emerald" },
              { Icon: Languages, k: "Multilingual Care", v: "7 Indian languages, native fluency.", c: "cyan" },
              { Icon: ShieldCheck, k: "Privacy Control", v: "End-to-end. You own your data.", c: "blue" },
              { Icon: History, k: "Health Timeline", v: "Your full medical history, visualised.", c: "emerald" },
            ].map((f) => <FeatureCard key={f.k} {...f} />)}
          </div>
        </div>
      </section>

      {/* 4. AI HEALTH ASSISTANT */}
      <section className="relative py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <SectionHead align="left" eyebrow="AI Health Assistant" title={<>Reports & prescriptions, <span className="text-gradient">in plain language</span></>}
              sub="Explain lab values, simplify dosages, prepare for your next visit — all in your language. Powered by GPT-5.2." />
            <div className="mt-8 grid grid-cols-2 gap-3">
              {[
                { Icon: FileText, k: "Report explanation" },
                { Icon: Pill, k: "Prescription explainer" },
                { Icon: HeartPulse, k: "Health education" },
                { Icon: Activity, k: "Appointment prep" },
                { Icon: Languages, k: "7 Indian languages" },
                { Icon: Brain, k: "Context-aware" },
              ].map(({ Icon, k }) => (
                <div key={k} className="glass rounded-xl p-3.5 flex items-center gap-3">
                  <Icon className="h-4 w-4 text-emerald-300" strokeWidth={1.6} />
                  <span className="text-sm">{k}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 flex items-start gap-2 text-xs text-white/55 max-w-xl">
              <AlertTriangle className="h-4 w-4 text-amber-400 mt-0.5 flex-shrink-0" />
              Health-ID provides informational support only and does not replace professional medical advice, diagnosis, or treatment.
            </div>
          </div>
          <div className="lg:col-span-6">
            <AIChatPreview />
          </div>
        </div>
      </section>

      {/* 5. MEDICAL RECORDS VAULT */}
      <section className="relative py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <VaultPreview />
          </div>
          <div className="lg:col-span-6 order-1 lg:order-2">
            <SectionHead align="left" eyebrow="Medical Records Vault" title={<>Every report. <span className="text-gradient">One private vault.</span></>}
              sub="Upload PDFs and images, filter by category, search in seconds. Your records are encrypted and only ever yours." />
            <ul className="mt-6 space-y-2 text-white/80">
              {["PDF & image upload (lab, prescription, imaging)", "Category filters & instant search", "Timeline view of your medical history", "Tamper-evident audit log per record", "Share with consent — revoke anytime"]
                .map((x) => (
                  <li key={x} className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" /> <span className="text-sm">{x}</span></li>
                ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 6. SECURITY */}
      <section className="relative py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <SectionHead eyebrow="Security" title={<>A <span className="text-gradient">vault you can trust</span></>}
            sub="Healthcare-grade security from day one. Built privacy-first to match India's DPDP and global health-data norms." />
          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { Icon: Lock, k: "Encrypted storage", v: "Records encrypted at rest and in transit." },
              { Icon: KeyRound, k: "Role-based access", v: "Fine-grained permissions per record and person." },
              { Icon: ScrollText, k: "Consent sharing", v: "Time-bound sharing links you can revoke instantly." },
              { Icon: History, k: "Audit logs", v: "Every view and share is logged transparently." },
              { Icon: Fingerprint, k: "Secure auth", v: "JWT sessions, bcrypt-hashed credentials." },
              { Icon: ShieldAlert, k: "Private by default", v: "No tracking, no ads, no third-party data resale." },
            ].map(({ Icon, k, v }) => (
              <div key={k} className="glass-card p-6">
                <div className="h-10 w-10 rounded-lg bg-cyan-500/10 border border-cyan-400/30 grid place-items-center">
                  <Icon className="h-5 w-5 text-cyan-300" strokeWidth={1.6} />
                </div>
                <div className="font-display text-lg mt-4">{k}</div>
                <div className="text-sm text-white/60 mt-1.5">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. MULTILINGUAL */}
      <section className="relative py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <SectionHead eyebrow="Multilingual" title={<>Speak to Health-ID in <span className="text-gradient">your language</span></>}
            sub="Care that meets people where they are. AI replies in your chosen language, with culturally aware context." />
          <div className="mt-12 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
            {LANGUAGES.map((l) => (
              <button key={l.code} onClick={() => changeLang(l.code)} data-testid={`lang-${l.code}`}
                className={`glass-card p-4 text-center ${lang === l.code ? "ring-grad" : ""}`}>
                <Globe2 className={`h-4 w-4 mx-auto ${lang === l.code ? "text-emerald-400" : "text-white/50"}`} />
                <div className="mt-2 font-display text-base">{l.label}</div>
                <div className="text-[10px] uppercase tracking-widest text-white/40 mt-1">{l.code}</div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 8. DASHBOARD PREVIEW */}
      <section className="relative py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <SectionHead eyebrow="Dashboard" title={<>A <span className="text-gradient">command center</span> for your health</>}
            sub="One unified surface for every part of your healthcare journey." />
          <div className="mt-14 glass-strong rounded-3xl p-4 md:p-6">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <DashCard Icon={Fingerprint} title="Health Profile" value="86%" sub="Profile completeness" tone="emerald" />
              <DashCard Icon={FileLock2} title="Records" value="24" sub="Stored documents" tone="cyan" />
              <DashCard Icon={Brain} title="AI Insights" value="3 new" sub="Awaiting review" tone="blue" />
              <DashCard Icon={CalendarDays} title="Appointments" value="2" sub="Upcoming this week" tone="emerald" />
              <DashCard Icon={ShieldAlert} title="Emergency Profile" value="Active" sub="QR ready" tone="cyan" />
              <DashCard Icon={Users} title="Family Members" value="4" sub="Linked accounts" tone="blue" />
            </div>
          </div>
        </div>
      </section>

      {/* 9. NOTIFICATIONS */}
      <section className="relative py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <SectionHead align="left" eyebrow="Notifications" title={<>Premium alerts, <span className="text-gradient">no noise</span></>}
              sub="A focused notification center that surfaces what truly matters." />
            <div className="mt-6 flex gap-3">
              <button className="btn-primary" data-testid="nots-cta-primary"><BellRing className="h-4 w-4" /> See it in action</button>
            </div>
          </div>
          <div className="lg:col-span-7">
            <NotificationsPreview />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative py-24">
        <div className="max-w-5xl mx-auto px-6 lg:px-10">
          <div className="glass-strong rounded-3xl p-10 md:p-14 text-center relative overflow-hidden">
            <div className="absolute -top-32 -right-32 orb orb-emerald" style={{ width: 360, height: 360 }} />
            <div className="absolute -bottom-32 -left-32 orb orb-cyan" style={{ width: 360, height: 360 }} />
            <div className="relative">
              <h2 className="font-display text-4xl md:text-5xl tracking-tighter leading-tight">
                Take control of your <span className="text-gradient">healthcare journey</span>
              </h2>
              <p className="mt-4 text-white/70 max-w-xl mx-auto">
                Join thousands building a private, intelligent, multilingual health identity for themselves and their family.
              </p>
              <div className="mt-8 flex justify-center gap-3 flex-wrap">
                <button onClick={() => nav(user ? "/app" : "/signup")} data-testid="cta-create" className="btn-primary">{user ? "Open Dashboard" : "Create Health-ID"} <ArrowRight className="h-4 w-4" /></button>
                <button onClick={() => nav("/login")} data-testid="cta-signin" className="btn-ghost">I already have an account</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. FOOTER */}
      <Footer />
    </div>
  );
}

/* ------------- Components ------------- */

function Nav({ lang, changeLang, user, t, nav }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 backdrop-blur-xl bg-[#05070f]/70">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-3.5 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2" data-testid="landing-logo">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center font-display font-bold text-[#04111a]">H</div>
          <span className="font-display text-xl">Health-ID</span>
          <span className="hidden sm:inline ml-2 text-[10px] tracking-[0.25em] uppercase text-white/40">India</span>
        </Link>
        <nav className="hidden lg:flex items-center gap-7 text-sm text-white/70">
          <a href="#features" className="hover:text-white transition">Features</a>
          <a href="#" onClick={(e) => { e.preventDefault(); document.querySelector("section:nth-of-type(4)")?.scrollIntoView({ behavior: "smooth" }); }} className="hover:text-white transition">AI Assistant</a>
          <a href="#" onClick={(e) => { e.preventDefault(); document.querySelector("section:nth-of-type(6)")?.scrollIntoView({ behavior: "smooth" }); }} className="hover:text-white transition">Security</a>
          <a href="#" onClick={(e) => { e.preventDefault(); document.querySelector("section:nth-of-type(7)")?.scrollIntoView({ behavior: "smooth" }); }} className="hover:text-white transition">Languages</a>
        </nav>
        <div className="flex items-center gap-2">
          <select value={lang} onChange={(e) => changeLang(e.target.value)} data-testid="landing-lang"
            className="hidden sm:block bg-white/5 border border-white/10 rounded-full px-3 py-1.5 text-xs text-white/80">
            {LANGUAGES.map((l) => <option key={l.code} value={l.code} className="bg-[#0a1020]">{l.label}</option>)}
          </select>
          {user ? (
            <button onClick={() => nav("/app")} className="btn-primary" data-testid="landing-open-app">Open app</button>
          ) : (
            <>
              <button onClick={() => nav("/login")} className="btn-ghost text-sm" data-testid="landing-signin">Sign in</button>
              <button onClick={() => nav("/signup")} className="btn-primary text-sm" data-testid="landing-getstarted">Get started</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function SectionHead({ eyebrow, title, sub, align = "center" }) {
  return (
    <div className={`max-w-3xl ${align === "center" ? "mx-auto text-center" : ""}`}>
      <div className="label-tag text-emerald-300/90">{eyebrow}</div>
      <h2 className="font-display text-4xl md:text-5xl tracking-tighter mt-3 leading-[1.05]">{title}</h2>
      {sub && <p className="mt-4 text-white/65 leading-relaxed">{sub}</p>}
    </div>
  );
}

function FeatureCard({ Icon, k, v, c }) {
  const tone = c === "emerald" ? "from-emerald-400/15 to-emerald-400/0 text-emerald-300 border-emerald-400/20"
    : c === "cyan" ? "from-cyan-400/15 to-cyan-400/0 text-cyan-300 border-cyan-400/20"
    : "from-blue-400/15 to-blue-400/0 text-blue-300 border-blue-400/20";
  return (
    <div className="glass-card p-5 group">
      <div className={`h-10 w-10 rounded-lg bg-gradient-to-br ${tone.split(" ").slice(0,2).join(" ")} border ${tone.split(" ").slice(3).join(" ")} grid place-items-center`}>
        <Icon className={`h-5 w-5 ${tone.split(" ")[2]}`} strokeWidth={1.6} />
      </div>
      <div className="mt-4 font-display text-base text-white">{k}</div>
      <div className="text-sm text-white/55 mt-1">{v}</div>
    </div>
  );
}

function AIChatPreview() {
  const msgs = [
    { r: "user", t: "Explain my HbA1c result of 6.4%" },
    { r: "ai", t: "An HbA1c of 6.4% suggests pre-diabetic range (normal < 5.7%, diabetes ≥ 6.5%). Recommendations: review diet (reduce refined carbs), 30 min activity daily, and re-test in 3 months. Discuss with your physician — this is informational." },
    { r: "user", t: "मुझे यह हिन्दी में समझाइए" },
    { r: "ai", t: "आपका HbA1c 6.4% प्री-डायबिटिक स्तर बताता है। डॉक्टर से सलाह लें, नियमित व्यायाम और संतुलित आहार रखें। यह केवल जानकारी है।" },
  ];
  return (
    <div className="glass-strong rounded-2xl p-4 md:p-5">
      <div className="flex items-center gap-2 px-1 pb-3 border-b border-white/5">
        <div className="h-2 w-2 rounded-full bg-emerald-400 pulse-dot" />
        <div className="text-xs text-white/60">Health-ID Assistant · GPT-5.2</div>
        <div className="ml-auto label-tag">Multilingual</div>
      </div>
      <div className="mt-4 space-y-2.5 max-h-[380px] overflow-hidden">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.r === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.r === "user" ? "bubble-user" : "bubble-ai"}`}>{m.t}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function VaultPreview() {
  const items = [
    { Icon: FileText, k: "Lipid Profile · Jun 2026", v: "PDF · Apollo Diagnostics", c: "emerald" },
    { Icon: ImageIcon, k: "Chest X-Ray", v: "Imaging · Max Healthcare", c: "cyan" },
    { Icon: FileText, k: "Diabetes Rx · Dr. Mehta", v: "Prescription", c: "blue" },
    { Icon: FileText, k: "Thyroid Panel", v: "PDF · Metropolis", c: "emerald" },
  ];
  return (
    <div className="glass-strong rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
        </div>
        <div className="text-xs text-white/50 ml-2">vault / 2026</div>
        <div className="ml-auto flex gap-1.5">
          {["All","Lab","Rx","Imaging"].map((c) => (
            <span key={c} className={`text-[10px] uppercase tracking-widest px-2 py-1 rounded-full ${c === "All" ? "bg-emerald-400/15 text-emerald-300 border border-emerald-400/30" : "border border-white/10 text-white/50"}`}>{c}</span>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.025] border border-white/5 hover:border-emerald-400/30 transition">
            <div className={`h-9 w-9 rounded-lg grid place-items-center ${it.c === "emerald" ? "bg-emerald-500/15 text-emerald-300" : it.c === "cyan" ? "bg-cyan-500/15 text-cyan-300" : "bg-blue-500/15 text-blue-300"}`}>
              <it.Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm truncate">{it.k}</div>
              <div className="text-xs text-white/50 truncate">{it.v}</div>
            </div>
            <Eye className="h-4 w-4 text-white/40 ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}

function DashCard({ Icon, title, value, sub, tone }) {
  const map = {
    emerald: "from-emerald-500/20 to-transparent border-emerald-400/20 text-emerald-300",
    cyan: "from-cyan-500/20 to-transparent border-cyan-400/20 text-cyan-300",
    blue: "from-blue-500/20 to-transparent border-blue-400/20 text-blue-300",
  };
  return (
    <div className={`relative rounded-2xl border ${map[tone].split(" ").slice(2,4).join(" ")} bg-gradient-to-br ${map[tone].split(" ").slice(0,2).join(" ")} p-5 overflow-hidden group`}>
      <div className="flex items-center justify-between">
        <div className="label-tag">{title}</div>
        <Icon className={`h-4 w-4 ${map[tone].split(" ").pop()}`} strokeWidth={1.6} />
      </div>
      <div className="font-display text-3xl mt-4">{value}</div>
      <div className="text-xs text-white/55 mt-1">{sub}</div>
    </div>
  );
}

function NotificationsPreview() {
  const items = [
    { Icon: Pill, k: "Medication reminder", v: "Metformin 500mg · 9:00 AM", tag: "Now", tone: "emerald" },
    { Icon: CalendarDays, k: "Appointment alert", v: "Dr. Mehta · Tomorrow, 11:30 AM", tag: "Soon", tone: "cyan" },
    { Icon: FileLock2, k: "Report uploaded", v: "Lipid Profile · processed", tag: "Done", tone: "blue" },
    { Icon: ShieldAlert, k: "Emergency contact updated", v: "Raj Sharma · +91 98765 43210", tag: "Saved", tone: "emerald" },
    { Icon: Brain, k: "AI explanation ready", v: "Your thyroid report is decoded", tag: "New", tone: "cyan" },
  ];
  const tone = (t) => t === "emerald" ? "bg-emerald-400/15 text-emerald-300 border-emerald-400/30"
    : t === "cyan" ? "bg-cyan-400/15 text-cyan-300 border-cyan-400/30"
    : "bg-blue-400/15 text-blue-300 border-blue-400/30";
  return (
    <div className="glass-strong rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2"><BellRing className="h-4 w-4 text-white/70" /> <span className="text-sm">Notifications</span></div>
        <span className="text-[10px] uppercase tracking-widest text-emerald-300">5 new</span>
      </div>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.025] border border-white/5">
            <div className={`h-9 w-9 rounded-lg border grid place-items-center ${tone(it.tone)}`}><it.Icon className="h-4 w-4" /></div>
            <div className="min-w-0 flex-1">
              <div className="text-sm">{it.k}</div>
              <div className="text-xs text-white/50">{it.v}</div>
            </div>
            <span className={`text-[10px] px-2 py-0.5 rounded-full border ${tone(it.tone)}`}>{it.tag}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-white/5 mt-12">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-12 grid md:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center font-display font-bold text-[#04111a]">H</div>
            <span className="font-display text-xl">Health-ID</span>
          </div>
          <p className="text-sm text-white/55 mt-4 max-w-xs">India's privacy-first digital health identity. Carry your records, decoded.</p>
          <div className="text-xs text-white/40 mt-4">www.health-id.in</div>
        </div>
        <FooterCol title="Product" items={[["Features", "#features"], ["AI Assistant", "#"], ["Vault", "#"], ["Dashboard", "#"]]} />
        <FooterCol title="Legal" items={[["Privacy Policy", "#"], ["Terms", "#"], ["Medical Disclaimer", "#"], ["Security", "#"]]} />
        <FooterCol title="Company" items={[["Contact", "#"], ["Roadmap", "#"], ["Status", "#"]]} />
      </div>
      <div className="border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-white/45">
          <div>© {new Date().getFullYear()} Health-ID · Designed for India</div>
          <div className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> DPDP-aligned · End-to-end secured</div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, items }) {
  return (
    <div>
      <div className="label-tag">{title}</div>
      <ul className="mt-3 space-y-2">
        {items.map(([t, h]) => <li key={t}><a href={h} className="text-sm text-white/70 hover:text-white transition">{t}</a></li>)}
      </ul>
    </div>
  );
}
