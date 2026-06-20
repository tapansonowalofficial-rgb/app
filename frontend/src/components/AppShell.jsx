import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { getT, LANGUAGES } from "@/i18n";
import { LayoutDashboard, FileLock2, Bot, Calendar, ShieldAlert, User, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";

export default function AppShell({ children }) {
  const { user, logout, lang, changeLang } = useAuth();
  const t = getT(lang);
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  const items = [
    { to: "/app", label: t.dashboard, icon: LayoutDashboard, end: true, tid: "nav-dashboard" },
    { to: "/app/profile", label: t.profile, icon: User, tid: "nav-profile" },
    { to: "/app/records", label: t.records, icon: FileLock2, tid: "nav-records" },
    { to: "/app/assistant", label: t.assistant, icon: Bot, tid: "nav-assistant" },
    { to: "/app/appointments", label: t.appointments, icon: Calendar, tid: "nav-appointments" },
    { to: "/app/emergency", label: t.emergency, icon: ShieldAlert, tid: "nav-emergency" },
  ];

  const handleLogout = () => { nav("/", { replace: true }); setTimeout(logout, 0); };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className={`${open ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 fixed md:sticky top-0 z-40 h-screen w-64 bg-white border-r border-border flex flex-col transition-transform`}>
        <div className="px-6 py-5 border-b border-border">
          <Link to="/app" className="flex items-center gap-2" data-testid="logo-link">
            <div className="h-9 w-9 rounded-md bg-forest text-white grid place-items-center font-heading font-semibold">H</div>
            <div>
              <div className="font-heading text-lg tracking-tight">Health-ID</div>
              <div className="text-[10px] tracking-[0.2em] text-muted-foreground uppercase">{user?.full_name?.split(" ")[0] || "Account"}</div>
            </div>
          </Link>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {items.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.end}
              data-testid={it.tid}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all btn-lift ${
                  isActive ? "bg-forest text-white" : "text-foreground hover:bg-sage/40"
                }`
              }
            >
              <it.icon className="h-4 w-4" strokeWidth={1.5} />
              <span>{it.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-border space-y-2">
          <div>
            <div className="label-tag text-muted-foreground mb-1 px-1">{t.language}</div>
            <select
              data-testid="lang-switcher"
              value={lang}
              onChange={(e) => changeLang(e.target.value)}
              className="w-full text-sm bg-white border border-border rounded-md px-2 py-1.5"
            >
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
          </div>
          <button
            data-testid="logout-btn"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-foreground hover:bg-sand"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} />
            {t.logout}
          </button>
        </div>
      </aside>

      {/* Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden sticky top-0 z-30 bg-background border-b border-border px-4 py-3 flex items-center justify-between">
          <button onClick={() => setOpen(!open)} data-testid="mobile-menu-btn">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="font-heading text-lg">Health-ID</div>
          <div className="w-5" />
        </header>
        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto" data-testid="app-main">
          {children}
        </main>
      </div>
    </div>
  );
}
