import React, { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { ArrowLeft, KeyRound, Sparkles } from "lucide-react";
import FxBackground from "@/components/FxBackground";

export default function ForgotPassword() {
  const { lang } = useAuth();
  const t = getT(lang);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(null); // null | { reset_url? }

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/request-reset", { email });
      setDone(data);
    } finally { setLoading(false); }
  };

  return (
    <div className="relative min-h-screen text-white grid lg:grid-cols-2">
      <FxBackground />
      <div className="hidden lg:flex flex-col justify-between p-10 border-r border-white/5">
        <Link to="/" className="inline-flex items-center gap-2" data-testid="forgot-back-home">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center font-display font-bold text-[#04111a]">H</div>
          <span className="font-display text-xl">Health-ID</span>
        </Link>
        <div className="space-y-4 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs uppercase tracking-widest text-emerald-300"><Sparkles className="h-3.5 w-3.5" /> Account recovery</div>
          <h2 className="font-display text-3xl tracking-tighter leading-tight">No password lockout, ever.</h2>
          <p className="text-white/65 text-sm">Enter your email and we'll send you a secure single-use link to reset your password.</p>
        </div>
        <div className="text-xs text-white/40">www.health-id.in</div>
      </div>

      <div className="relative flex flex-col">
        <div className="p-5">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white" data-testid="forgot-back-link">
            <ArrowLeft className="h-4 w-4" /> Back to sign in
          </Link>
        </div>
        <div className="flex-1 grid place-items-center p-6">
          <form onSubmit={submit} className="w-full max-w-sm glass-strong rounded-2xl p-7 space-y-5 fade-up" data-testid="forgot-form">
            <div>
              <div className="label-tag text-emerald-300/90 inline-flex items-center gap-1.5"><KeyRound className="h-3 w-3" /> {t.resetPassword}</div>
              <h1 className="font-display text-3xl tracking-tight mt-1.5">{t.forgotPassword}</h1>
              <p className="text-sm text-white/55 mt-1">We'll send a one-time secure link.</p>
            </div>
            {done ? (
              <div className="space-y-3" data-testid="forgot-success">
                <div className="text-sm text-emerald-300">{t.resetSent}</div>
                {done.reset_url && (
                  <div className="text-xs text-white/60 break-all p-3 rounded-lg bg-white/[0.04] border border-white/10">
                    Dev mode link: <a href={done.reset_url} className="text-emerald-300 hover:text-emerald-200" data-testid="forgot-dev-link">{done.reset_url}</a>
                  </div>
                )}
                <Link to="/login" className="btn-primary w-full justify-center text-sm">Back to sign in</Link>
              </div>
            ) : (
              <>
                <label className="block">
                  <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">{t.email}</span>
                  <input type="email" value={email} required onChange={(e) => setEmail(e.target.value)} className="input-dark" data-testid="forgot-email" />
                </label>
                <button type="submit" disabled={loading} className="btn-primary w-full justify-center disabled:opacity-50" data-testid="forgot-submit">
                  {loading ? "…" : t.requestReset}
                </button>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
