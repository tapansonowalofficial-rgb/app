import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { ArrowLeft } from "lucide-react";

export default function AuthPage({ mode = "login" }) {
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
      if (isSignup) await signup(name, email, password);
      else await login(email, password);
      nav(loc.state?.from || "/app");
    } catch (e) {
      setErr(e?.response?.data?.detail || "Something went wrong");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-background grid lg:grid-cols-2">
      <div className="hidden lg:block relative">
        <img
          src="https://images.unsplash.com/photo-1612349316228-5942a9b489c2?crop=entropy&cs=srgb&fm=jpg&w=900&q=80"
          alt="Doctor"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-forest/80 via-forest/40 to-transparent" />
        <div className="relative h-full p-10 flex flex-col justify-end text-white">
          <div className="font-heading text-4xl tracking-tighter leading-none mb-3">Health-ID</div>
          <p className="max-w-sm text-white/90">{t.tagline}</p>
        </div>
      </div>

      <div className="flex flex-col">
        <div className="p-6">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground" data-testid="auth-back-home">
            <ArrowLeft className="h-4 w-4" /> Home
          </Link>
        </div>
        <div className="flex-1 grid place-items-center p-6">
          <form onSubmit={submit} className="w-full max-w-sm space-y-5" data-testid="auth-form">
            <div>
              <div className="label-tag text-muted-foreground">Health-ID</div>
              <h1 className="font-heading text-3xl tracking-tight mt-1">{isSignup ? t.signUp : t.signIn}</h1>
            </div>
            {isSignup && (
              <Field label={t.fullName} value={name} onChange={setName} required tid="signup-name" />
            )}
            <Field label={t.email} type="email" value={email} onChange={setEmail} required tid="auth-email" />
            <Field label={t.password} type="password" value={password} onChange={setPassword} required tid="auth-password" />
            {err && <div className="text-sm text-terracotta" data-testid="auth-error">{err}</div>}
            <button
              type="submit"
              disabled={loading}
              data-testid="auth-submit"
              className="w-full py-3 rounded-md bg-forest text-white font-medium btn-lift disabled:opacity-60"
            >
              {loading ? "…" : (isSignup ? t.signUp : t.signIn)}
            </button>
            <div className="text-sm text-muted-foreground text-center">
              {isSignup ? (
                <>Already have an account? <Link to="/login" className="text-forest font-medium" data-testid="auth-to-login">{t.signIn}</Link></>
              ) : (
                <>New here? <Link to="/signup" className="text-forest font-medium" data-testid="auth-to-signup">{t.signUp}</Link></>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function Field({ label, type = "text", value, onChange, required, tid }) {
  return (
    <label className="block">
      <span className="block text-sm mb-1.5">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        data-testid={tid}
        className="w-full px-3 py-2.5 border border-border rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-forest focus:border-forest"
      />
    </label>
  );
}
