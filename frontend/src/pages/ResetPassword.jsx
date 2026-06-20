import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { CheckCircle2, KeyRound } from "lucide-react";
import FxBackground from "@/components/FxBackground";
import { toast } from "sonner";

export default function ResetPassword() {
  const { lang } = useAuth();
  const t = getT(lang);
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [pw, setPw] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, new_password: pw });
      setDone(true);
      toast.success(t.passwordUpdated);
      setTimeout(() => nav("/login"), 1800);
    } catch (e) {
      setErr(e?.response?.data?.detail || "Reset failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="relative min-h-screen text-white grid place-items-center p-6">
      <FxBackground />
      <form onSubmit={submit} className="w-full max-w-sm glass-strong rounded-2xl p-7 space-y-5 fade-up" data-testid="reset-form">
        <div>
          <div className="label-tag text-emerald-300/90 inline-flex items-center gap-1.5"><KeyRound className="h-3 w-3" /> {t.resetPassword}</div>
          <h1 className="font-display text-3xl tracking-tight mt-1.5">{t.newPassword}</h1>
          <p className="text-sm text-white/55 mt-1">Minimum 6 characters.</p>
        </div>
        {!token && <div className="text-sm text-red-400">Missing or invalid token in the URL.</div>}
        {done ? (
          <div className="text-emerald-300 inline-flex items-center gap-2 text-sm" data-testid="reset-success">
            <CheckCircle2 className="h-4 w-4" /> {t.passwordUpdated}
          </div>
        ) : (
          <>
            <label className="block">
              <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">{t.newPassword}</span>
              <input type="password" value={pw} required minLength={6}
                onChange={(e) => setPw(e.target.value)}
                className="input-dark" data-testid="reset-password" />
            </label>
            {err && <div className="text-sm text-red-400" data-testid="reset-error">{err}</div>}
            <button type="submit" disabled={loading || !token} className="btn-primary w-full justify-center disabled:opacity-50" data-testid="reset-submit">
              {loading ? "…" : t.resetPassword}
            </button>
          </>
        )}
        <Link to="/login" className="block text-sm text-white/55 hover:text-white text-center" data-testid="reset-back-link">Back to sign in</Link>
      </form>
    </div>
  );
}
