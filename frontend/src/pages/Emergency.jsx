import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { ShieldAlert, Phone, Printer, QrCode } from "lucide-react";

export default function Emergency() {
  const { lang, user } = useAuth();
  const t = getT(lang);
  const [p, setP] = useState({});
  useEffect(() => { api.get("/profile").then((r) => setP(r.data || {})); }, []);

  return (
    <div className="space-y-6" data-testid="emergency-page">
      <div>
        <div className="label-tag text-emerald-300/90">{t.emergency}</div>
        <h1 className="font-display text-4xl tracking-tighter mt-2">{t.emergencyTitle}</h1>
        <p className="text-white/55 mt-2 text-sm">{t.emergencyHint}</p>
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
          <div className="h-16 w-16 rounded-md bg-white p-1.5 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.6)]">
            <div className="h-full w-full grid grid-cols-5 grid-rows-5 gap-[2px]">
              {[1,1,1,0,1, 1,0,1,0,1, 1,1,1,1,0, 0,1,0,1,1, 1,1,1,0,1].map((v, i) => <div key={i} className={v ? "bg-[#04111a]" : "bg-white"} />)}
            </div>
          </div>
        </div>
      </div>

      <button onClick={() => window.print()} className="btn-ghost" data-testid="emg-print">
        <Printer className="h-4 w-4" /> Print card
      </button>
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
        {arr.length ? arr.map((x, i) => (
          <span key={i} className={`inline-block px-2.5 py-1 rounded-full mr-1.5 mb-1.5 text-xs border ${
            accent === "red" ? "bg-red-500/15 text-red-200 border-red-400/30" : "bg-white/[0.04] text-white/80 border-white/10"
          }`}>{x}</span>
        )) : <span className="text-white/40 text-sm">—</span>}
      </div>
    </div>
  );
}
