import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { getT, LANGUAGES } from "@/i18n";
import { Toaster } from "sonner";
import {
  LayoutDashboard, FileLock2, Bot, Calendar, ShieldAlert, User, LogOut, Menu, X, Bell, Sparkles, History, Users, Stethoscope
} from "lucide-react";
import NotificationCenter from "@/components/NotificationCenter";
import MemberSwitcher from "@/components/MemberSwitcher";

export default function AppShell({ children }) {
  const { user, logout, lang, changeLang } = useAuth();
  const t = getT(lang);
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const items = [
    { to: "/app", label: t.dashboard, icon: LayoutDashboard, end: true, tid: "nav-dashboard" },
    { to: "/app/profile", label: t.profile, icon: User, tid: "nav-profile" },
    { to: "/app/family", label: t.family, icon: Users, tid: "nav-family" },
    { to: "/app/records", label: t.records, icon: FileLock2, tid: "nav-records" },
    { to: "/app/assistant", label: t.assistant, icon: Bot, tid: "nav-assistant" },
    { to: "/app/appointments", label: t.appointments, icon: Calendar, tid: "nav-appointments" },
    { to: "/app/timeline", label: "Timeline", icon: History, tid: "nav-timeline" },
    { to: "/app/consents", label: "Doctor access", icon: Stethoscope, tid: "nav-consents" },
    { to: "/app/emergency", label: t.emergency, icon: ShieldAlert, tid: "nav-emergency" },
  ];

  const handleLogout = () => { nav("/", { replace: true }); setTimeout(logout, 0); };

  return (
    <div className="min-h-screen text-white flex">
      {/* Sidebar */}
      <aside className={`${open ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 fixed md:sticky top-0 z-40 h-screen w-64 glass-strong flex flex-col transition-transform`}>
        <div className="px-6 py-5 border-b border-white/5">
          <Link to="/app" className="flex items-center gap-2.5" data-testid="logo-link">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center font-display font-bold text-[#04111a]">H</div>
            <div>
              <div className="font-display text-lg leading-none">Health-ID</div>
              <div className="text-[10px] tracking-[0.22em] text-white/45 uppercase mt-1">{user?.full_name?.split(" ")[0] || "Account"}</div>
            </div>
          </Link>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {items.map((it) => (
            <NavLink
              key={it.to} to={it.to} end={it.end} data-testid={it.tid} onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-emerald-400/20 to-cyan-400/10 text-white border border-emerald-400/30"
                    : "text-white/70 hover:text-white hover:bg-white/[0.04]"
                }`
              }
            >
              <it.icon className="h-4 w-4" strokeWidth={1.6} />
              <span>{it.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-white/5 space-y-3">
          <div>
            <div className="label-tag mb-1.5 px-1">{t.language}</div>
            <select value={lang} onChange={(e) => changeLang(e.target.value)} data-testid="lang-switcher"
              className="w-full text-sm bg-white/5 border border-white/10 rounded-lg px-2.5 py-2 text-white/85">
              {LANGUAGES.map((l) => <option key={l.code} value={l.code} className="bg-[#0a1020]">{l.label}</option>)}
            </select>
          </div>
          <button onClick={handleLogout} data-testid="logout-btn"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/75 hover:text-white hover:bg-white/[0.05]">
            <LogOut className="h-4 w-4" /> {t.logout}
          </button>
        </div>
      </aside>

      {/* Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#05070f]/70 border-b border-white/5 px-4 md:px-8 py-3 flex items-center gap-3">
          <button onClick={() => setOpen(!open)} data-testid="mobile-menu-btn" className="md:hidden p-2 -ml-2">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="md:hidden font-display text-base">Health-ID</div>
          <div className="hidden md:flex items-center gap-2 text-xs text-white/55">
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
            Powered by GPT-5.2 · Multilingual
          </div>
          <div className="ml-auto flex items-center gap-2">
            <MemberSwitcher />
            <button onClick={() => setNotifOpen(true)} data-testid="header-notifications" className="relative p-2 rounded-full hover:bg-white/5 transition">
              <Bell className="h-5 w-5 text-white/75" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-400 pulse-dot" />
            </button>
            <div className="hidden sm:flex items-center gap-2 pl-3 ml-1 border-l border-white/10">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center text-[#04111a] font-display font-bold text-sm">
                {(user?.full_name || "U").slice(0, 1).toUpperCase()}
              </div>
              <div className="text-xs leading-tight">
                <div className="text-white/90">{user?.full_name?.split(" ")[0]}</div>
                <div className="text-white/40">{user?.email}</div>
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto" data-testid="app-main">
          {children}
        </main>
      </div>

      <NotificationCenter open={notifOpen} onClose={() => setNotifOpen(false)} />
      <Toaster
        theme="dark"
        position="top-right"
        toastOptions={{
          style: {
            background: "rgba(10,16,32,0.9)",
            border: "1px solid rgba(255,255,255,0.1)",
            color: "white",
            backdropFilter: "blur(12px)",
          },
        }}
      />
    </div>
  );
}
