import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Toaster } from "sonner";
import { Stethoscope, Users, LogOut, Sparkles } from "lucide-react";

export default function DoctorShell({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const handleLogout = () => { nav("/", { replace: true }); setTimeout(logout, 0); };

  return (
    <div className="min-h-screen text-white flex">
      <aside className="sticky top-0 z-40 h-screen w-60 glass-strong flex flex-col">
        <div className="px-5 py-5 border-b border-white/5">
          <Link to="/doctor" className="flex items-center gap-2.5" data-testid="doctor-logo">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center font-display font-bold text-[#04111a]">H</div>
            <div>
              <div className="font-display text-lg leading-none">Health-ID</div>
              <div className="text-[10px] tracking-[0.22em] text-emerald-300/80 uppercase mt-1">Doctor portal</div>
            </div>
          </Link>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          <NavLink to="/doctor" end data-testid="dnav-dashboard"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                isActive ? "bg-gradient-to-r from-emerald-400/20 to-cyan-400/10 text-white border border-emerald-400/30"
                : "text-white/70 hover:text-white hover:bg-white/[0.04]"}`
            }>
            <Users className="h-4 w-4" /> Patients
          </NavLink>
        </nav>
        <div className="px-3 py-4 border-t border-white/5">
          <div className="px-2 mb-2">
            <div className="text-xs text-white/85 truncate">Dr. {user?.full_name?.replace(/^Dr\.?\s*/i, "") || "Doctor"}</div>
            <div className="text-[10px] text-white/45 truncate">{user?.email}</div>
          </div>
          <button onClick={handleLogout} data-testid="doctor-logout"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/75 hover:text-white hover:bg-white/[0.05]">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#05070f]/70 border-b border-white/5 px-4 md:px-8 py-3 flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-white/55">
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" /> Consent-based access · End-to-end secured
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center text-[#04111a] font-display font-bold text-sm" aria-label="Doctor avatar">
              <Stethoscope className="h-4 w-4" />
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
      <Toaster theme="dark" position="top-right"
        toastOptions={{ style: { background: "rgba(10,16,32,0.9)", border: "1px solid rgba(255,255,255,0.1)", color: "white", backdropFilter: "blur(12px)" } }} />
    </div>
  );
}
