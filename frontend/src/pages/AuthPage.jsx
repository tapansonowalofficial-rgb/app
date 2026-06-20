import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { ArrowLeft, Fingerprint, ShieldCheck, Sparkles } from "lucide-react";
import FxBackground from "@/components/FxBackground";
import { toast } from "sonner";

export default function AuthPage({ mode = "login", role }) {
  const { lang, login, signup } = useAuth();
  const t = getT(lang);
  const nav = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const isSignup = mode === "signup";

  const submit = async (e) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      let u;
      if (isSignup) { u = await signup(name, email, password, role || "patient"); toast.success("Welcome to Health-ID"); }
      else { u = await login(email, password); toast.success("Signed in"); }
      const dest = u.role === "doctor" ? "/doctor" : (loc.state?.from || "/app");
      nav(dest);
    } catch (e) {
      setErr(e?.response?.data?.detail || "Something went wrong");
    } finally { setLoading(false); }
  };

  return (
    <div className="relative min-h-screen text-white grid lg:grid-cols-2">
      <FxBackground />
      {/* Left visual */}
      <div className="relative hidden lg:flex flex-col justify-between p-10 border-r border-white/5 overflow-hidden">
        <Link to="/" className="inline-flex items-center gap-2" data-testid="auth-back-home">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center font-display font-bold text-[#04111a]">H</div>
          <span className="font-display text-xl">Health-ID</span>
        </Link>
        <div className="space-y-6 relative z-10 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs uppercase tracking-widest text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" /> Digital Health Identity
          </div>
          <h2 className="font-display text-4xl tracking-tighter leading-tight">
            Your complete <span className="text-gradient">healthcare journey</span>, in one identity.
          </h2>
          <div className="space-y-3 text-white/70 text-sm">
            <div className="flex items-center gap-2"><Fingerprint className="h-4 w-4 text-emerald-300" /> One profile across every doctor</div>
            <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-cyan-300" /> End-to-end encryption</div>
            <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-blue-300" /> AI explains every report</div>
          </div>
        </div>
        <div className="text-xs text-white/40">www.health-id.in</div>
      </div>

      {/* Right form */}
      <div className="relative flex flex-col">
        <div className="p-5">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white" data-testid="auth-back-link">
            <ArrowLeft className="h-4 w-4" /> Home
          </Link>
        </div>
        <div className="flex-1 grid place-items-center p-6">
          <form onSubmit={submit} className="w-full max-w-sm glass-strong rounded-2xl p-7 space-y-5 fade-up" data-testid="auth-form">
            <div>
              <div className="label-tag">Health-ID</div>
              <h1 className="font-display text-3xl tracking-tight mt-1.5">
                {role === "doctor" ? "Doctor signup" : (isSignup ? "Create your account" : "Welcome back")}
              </h1>
              <p className="text-sm text-white/55 mt-1">{isSignup ? "It takes under a minute." : "Sign in to your health identity."}</p>
            </div>
            {isSignup && <Field label={t.fullName} value={name} onChange={setName} required tid="signup-name" />}
            <Field label={t.email} type="email" value={email} onChange={setEmail} required tid="auth-email" />
            <Field label={t.password} type="password" value={password} onChange={setPassword} required tid="auth-password" />
            {err && <div className="text-sm text-red-400" data-testid="auth-error">{err}</div>}
            <button type="submit" disabled={loading} data-testid="auth-submit" className="btn-primary w-full justify-center">
              {loading ? "…" : (isSignup ? t.signUp : t.signIn)}
            </button>
            <div className="text-sm text-white/55 text-center">
              <Link to="/forgot" className="text-emerald-300 hover:text-emerald-200" data-testid="auth-forgot-link">{t.forgotPassword}</Link>
            </div>
            <div className="text-sm text-white/55 text-center">
              {isSignup ? (
                <>Already have an account? <Link to="/login" className="text-emerald-300 hover:text-emerald-200" data-testid="auth-to-login">{t.signIn}</Link></>
              ) : (
                <>New here? <Link to="/signup" className="text-emerald-300 hover:text-emerald-200" data-testid="auth-to-signup">{t.signUp}</Link></>
              )}
            </div>
            {!isSignup && (
              <div className="text-xs text-white/45 text-center">
                Are you a clinician? <Link to="/doctor-signup" className="text-emerald-300 hover:text-emerald-200" data-testid="auth-doctor-link">Sign up as doctor</Link>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

function Field({ label, type = "text", value, onChange, required, tid }) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">{label}</span>
      <input
        type={type} value={value} required={required}
        onChange={(e) => onChange(e.target.value)}
        data-testid={tid}
        className="input-dark"
      />
    </label>
  );
}
