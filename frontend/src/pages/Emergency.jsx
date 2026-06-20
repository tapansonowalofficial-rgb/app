import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { ShieldAlert, Phone, Printer, Share2, Link as LinkIcon, RotateCw, X, Copy, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function Emergency() {
  const { lang, user } = useAuth();
  const t = getT(lang);
  const [p, setP] = useState({});
  const [shareId, setShareId] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    api.get("/profile").then((r) => setP(r.data || {}));
    api.get("/emergency/share").then((r) => setShareId(r.data?.share_id || null)).catch(() => {});
  }, []);

  const publicUrl = shareId ? `${window.location.origin}/e/${shareId}` : "";

  const createShare = async () => {
    const { data } = await api.post("/emergency/share");
    setShareId(data.share_id);
    setShareOpen(true);
    toast.success("Share link ready");
  };
  const rotate = async () => {
    const { data } = await api.post("/emergency/share");
    setShareId(data.share_id);
    toast.success("New link generated");
  };
  const revoke = async () => {
    if (!window.confirm("Revoke share link? It will stop working immediately.")) return;
    await api.delete("/emergency/share");
    setShareId(null);
    setShareOpen(false);
    toast.success("Link revoked");
  };
  const copy = async () => {
    if (!publicUrl) return;
    await navigator.clipboard.writeText(publicUrl);
    toast.success("Copied");
  };

  return (
    <div className="space-y-6" data-testid="emergency-page">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-tag text-emerald-300/90">{t.emergency}</div>
          <h1 className="font-display text-4xl tracking-tighter mt-2">{t.emergencyTitle}</h1>
          <p className="text-white/55 mt-2 text-sm">{t.emergencyHint}</p>
        </div>
        <div className="flex gap-2">
          {!shareId ? (
            <button onClick={createShare} className="btn-primary" data-testid="emg-share-create">
              <Share2 className="h-4 w-4" /> {t.shareEmergency}
            </button>
          ) : (
            <button onClick={() => setShareOpen(true)} className="btn-primary" data-testid="emg-share-open">
              <Share2 className="h-4 w-4" /> Share link
            </button>
          )}
          <button onClick={() => window.print()} className="btn-ghost" data-testid="emg-print">
            <Printer className="h-4 w-4" /> Print
          </button>
        </div>
      </div>

      <div className="max-w-3xl glass-strong rounded-3xl overflow-hidden ring-grad">
        <div className="bg-gradient-to-r from-red-500/20 via-rose-500/10 to-transparent border-b border-white/5 p-6 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-red-500/15 border border-red-400/30 grid place-items-center">
            <ShieldAlert className="h-6 w-6 text-red-300" strokeWidth={1.6} />
          </div>
          <div className="flex-1">
            <div className="label-tag text-red-300/90">Health-ID · Emergency</div>
            <div className="font-display text-2xl tracking-tight">{p.full_name || user?.full_name}</div>
          </div>
          <div className="hidden sm:flex items-center gap-1 text-xs text-emerald-300"><span className="h-2 w-2 rounded-full bg-emerald-400 pulse-dot" /> ACTIVE</div>
        </div>

        <div className="p-6 grid grid-cols-2 md:grid-cols-3 gap-5">
          <Row k={t.bloodGroup} v={p.blood_group || "—"} accent="red" />
          <Row k={t.dob} v={p.date_of_birth || "—"} />
          <Row k={t.gender} v={p.gender || "—"} />
          <Row k={t.phone} v={p.phone || "—"} />
          <Row k={t.organDonor} v={p.organ_donor ? "Yes" : "No"} />
          <Row k="Height / Weight" v={`${p.height_cm || "—"}cm / ${p.weight_kg || "—"}kg`} />
          <ListRow k={t.allergies} v={p.allergies} accent="red" />
          <ListRow k={t.conditions} v={p.conditions} />
          <ListRow k={t.medications} v={p.medications} />
        </div>

        <div className="border-t border-white/5 bg-white/[0.025] p-6 flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="label-tag">Emergency contact</div>
            <div className="font-display text-lg mt-1">{p.emergency_contact_name || "—"}
              {p.emergency_contact_relation && <span className="text-white/45 font-normal"> · {p.emergency_contact_relation}</span>}
            </div>
          </div>
          {p.emergency_contact_phone && (
            <a href={`tel:${p.emergency_contact_phone}`} className="btn-primary" data-testid="emg-call">
              <Phone className="h-4 w-4" /> {p.emergency_contact_phone}
            </a>
          )}
          <ScannableQR url={publicUrl} />
        </div>
      </div>

      {shareOpen && shareId && (
        <ShareDialog url={publicUrl} onCopy={copy} onRotate={rotate} onRevoke={revoke} onClose={() => setShareOpen(false)} t={t} />
      )}
    </div>
  );
}

/* ─── helpers ─── */
function ScannableQR({ url }) {
  if (!url) {
    return (
      <div className="h-16 w-16 rounded-md bg-white p-1.5 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.6)]" aria-hidden="true">
        <div className="h-full w-full grid grid-cols-5 grid-rows-5 gap-[2px]">
          {[1,1,1,0,1, 1,0,1,0,1, 1,1,1,1,0, 0,1,0,1,1, 1,1,1,0,1].map((v, i) => <div key={`qr-cell-${i}`} className={v ? "bg-[#04111a]" : "bg-white"} />)}
        </div>
      </div>
    );
  }
  const src = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&margin=8&data=${encodeURIComponent(url)}`;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="h-20 w-20 rounded-md bg-white p-1.5 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.6)] block" data-testid="emg-qr" title="Public emergency card">
      <img src={src} alt="Scannable QR for public emergency card" className="h-full w-full" />
    </a>
  );
}

function ShareDialog({ url, onCopy, onRotate, onRevoke, onClose, t }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="share-title" data-testid="share-dialog">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-md glass-strong rounded-2xl p-6 fade-up">
        <button onClick={onClose} aria-label="Close" className="absolute top-3 right-3 p-2 rounded-full hover:bg-white/5" data-testid="share-close"><X className="h-4 w-4" /></button>
        <div className="label-tag text-emerald-300/90 inline-flex items-center gap-1.5"><LinkIcon className="h-3 w-3" /> Public link</div>
        <h2 id="share-title" className="font-display text-2xl tracking-tight mt-1.5">{t.shareEmergency}</h2>
        <p className="text-sm text-white/55 mt-1">{t.shareHint}</p>

        <div className="mt-4 flex items-center gap-2">
          <input value={url} readOnly className="input-dark text-xs font-mono" data-testid="share-url" />
          <button onClick={onCopy} className="btn-ghost text-sm" data-testid="share-copy"><Copy className="h-4 w-4" /></button>
        </div>

        <div className="mt-5 flex justify-center">
          <a href={url} target="_blank" rel="noopener noreferrer" className="block rounded-md bg-white p-2 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.6)]">
            <img src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=12&data=${encodeURIComponent(url)}`} alt="QR" className="h-44 w-44" />
          </a>
        </div>

        <div className="mt-5 flex items-center justify-between text-xs text-white/55">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 inline mr-1" />
          Read-only · You can revoke any time
        </div>

        <div className="mt-4 flex gap-2">
          <button onClick={onRotate} className="btn-ghost text-sm flex-1 justify-center" data-testid="share-rotate"><RotateCw className="h-4 w-4" /> Rotate</button>
          <button onClick={onRevoke} className="text-sm flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-red-500/15 text-red-200 border border-red-400/30 hover:bg-red-500/25 transition" data-testid="share-revoke">
            <X className="h-4 w-4" /> {t.revokeShare}
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ k, v, accent }) {
  return (
    <div>
      <div className="label-tag">{k}</div>
      <div className={`mt-1.5 font-display ${accent === "red" ? "text-red-300 text-xl" : "text-white"}`}>{v}</div>
    </div>
  );
}
function ListRow({ k, v, accent }) {
  const arr = Array.isArray(v) ? v : [];
  return (
    <div className="col-span-2 md:col-span-3">
      <div className="label-tag">{k}</div>
      <div className="mt-2">
        {arr.length ? arr.map((x) => (
          <span key={x} className={`inline-block px-2.5 py-1 rounded-full mr-1.5 mb-1.5 text-xs border ${
            accent === "red" ? "bg-red-500/15 text-red-200 border-red-400/30" : "bg-white/[0.04] text-white/80 border-white/10"
          }`}>{x}</span>
        )) : <span className="text-white/40 text-sm">—</span>}
      </div>
    </div>
  );
}
