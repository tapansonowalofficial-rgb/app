import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { getT, LANGUAGES } from "@/i18n";
import { ShieldCheck, FileLock2, Bot, Languages, Heart, ArrowRight, CheckCircle2 } from "lucide-react";

export default function Landing() {
  const { lang, changeLang, user } = useAuth();
  const t = getT(lang);
  const nav = useNavigate();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <header className="sticky top-0 z-30 bg-background/95 border-b border-border">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="landing-logo">
            <div className="h-9 w-9 rounded-md bg-forest text-white grid place-items-center font-heading font-semibold">H</div>
            <span className="font-heading text-xl tracking-tight">Health-ID</span>
          </Link>
          <div className="flex items-center gap-3">
            <select
              data-testid="landing-lang"
              value={lang}
              onChange={(e) => changeLang(e.target.value)}
              className="text-sm bg-transparent border border-border rounded-md px-2 py-1.5"
            >
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
            {user ? (
              <Link to="/app" className="px-4 py-2 rounded-md bg-forest text-white text-sm btn-lift" data-testid="landing-open-app">
                {t.dashboard}
              </Link>
            ) : (
              <>
                <button onClick={() => nav("/login")} data-testid="landing-signin" className="text-sm px-3 py-2 rounded-md hover:bg-sand">
                  {t.signIn}
                </button>
                <button onClick={() => nav("/signup")} data-testid="landing-getstarted" className="text-sm px-4 py-2 rounded-md bg-forest text-white btn-lift">
                  {t.getStarted}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero - Bento */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pt-16 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 fade-up">
            <div className="label-tag text-muted-foreground mb-5">India  ·  Privacy-first  ·  AI-assisted</div>
            <h1 className="font-heading text-5xl sm:text-6xl lg:text-7xl tracking-tighter leading-[1] font-medium">
              {t.tagline}
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-xl leading-relaxed">
              {t.heroSub}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={() => nav(user ? "/app" : "/signup")}
                data-testid="hero-cta-primary"
                className="px-5 py-3 rounded-md bg-forest text-white font-medium btn-lift inline-flex items-center gap-2"
              >
                {user ? t.dashboard : t.getStarted} <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => nav(user ? "/app/assistant" : "/login")}
                data-testid="hero-cta-secondary"
                className="px-5 py-3 rounded-md border border-border bg-white font-medium btn-lift"
              >
                {t.askAI}
              </button>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted-foreground">
              {["End-to-end security", "ABDM-ready (v3)", "7 Indian languages", "AI report explainers"].map((x) => (
                <div key={x} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-forest" /> {x}</div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 lg:pl-4 fade-up" style={{ animationDelay: "120ms" }}>
            <div className="relative rounded-xl overflow-hidden border border-border bg-sand grain">
              <img
                src="https://images.unsplash.com/photo-1639979511572-ff346bc5b3b7?crop=entropy&cs=srgb&fm=jpg&w=900&q=80"
                alt="Indian family"
                className="w-full h-[420px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-forest/40 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-sm rounded-lg p-4 border border-border">
                <div className="label-tag text-muted-foreground">Emergency profile</div>
                <div className="mt-1 font-heading text-lg">Blood: B+  ·  No known allergies</div>
                <div className="text-xs text-muted-foreground">Scannable card · Visible without login</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <FeatureCard cls="md:col-span-7 bg-forest text-white" Icon={ShieldCheck}
            title="One identity, every doctor, every clinic"
            body="A single secure profile that travels with you across hospitals, pharmacies, and consultations."
            tid="feat-identity" iconCls="text-sage"
          />
          <FeatureCard cls="md:col-span-5 bg-white" Icon={FileLock2}
            title="Medical Vault"
            body="Store prescriptions, lab reports & imaging. Search by title, filter by type."
            tid="feat-vault"
          />
          <FeatureCard cls="md:col-span-5 bg-sand" Icon={Bot}
            title="AI that actually explains"
            body="Decode complex reports and prescriptions into plain language—your language."
            tid="feat-ai"
          />
          <FeatureCard cls="md:col-span-7 bg-sage/60" Icon={Languages}
            title="Built for India: 7 languages"
            body="English · हिन्दी · বাংলা · অসমীয়া · தமிழ் · తెలుగు · मराठी"
            tid="feat-lang"
          />
        </div>

        <div className="mt-16 border-t border-border pt-10 flex flex-col md:flex-row justify-between gap-6">
          <div>
            <div className="font-heading text-2xl flex items-center gap-2"><Heart className="h-5 w-5 text-terracotta" /> Health-ID</div>
            <p className="text-sm text-muted-foreground mt-2 max-w-md">{t.disclaimer}</p>
          </div>
          <div className="text-sm text-muted-foreground">© {new Date().getFullYear()} Health-ID · health-id.in</div>
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ Icon, title, body, cls = "", tid, iconCls = "text-forest" }) {
  return (
    <div className={`rounded-xl border border-border p-8 ${cls}`} data-testid={tid}>
      <Icon className={`h-7 w-7 ${iconCls}`} strokeWidth={1.5} />
      <h3 className="font-heading text-2xl mt-4 tracking-tight">{title}</h3>
      <p className="mt-2 text-sm opacity-90 leading-relaxed">{body}</p>
    </div>
  );
}
