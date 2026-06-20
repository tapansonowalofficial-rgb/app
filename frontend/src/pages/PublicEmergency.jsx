import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "@/lib/api";
import { ShieldAlert, Phone, AlertTriangle } from "lucide-react";
import FxBackground from "@/components/FxBackground";

export default function PublicEmergency() {
  const { shareId } = useParams();
  const [p, setP] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api.get(`/public/emergency/${shareId}`)
      .then((r) => setP(r.data))
      .catch((e) => setErr(e?.response?.data?.detail || "Not found"));
  }, [shareId]);

  return (
    <div className="relative min-h-screen text-white p-4 md:p-10">
      <FxBackground />
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-2 mb-6">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 grid place-items-center font-display font-bold text-[#04111a]">H</div>
          <div>
            <div className="font-display text-lg leading-none">Health-ID</div>
            <div className="text-[10px] tracking-[0.22em] uppercase text-white/45 mt-1">Public emergency card</div>
          </div>
        </div>

        {err && (
          <div className="glass-strong rounded-2xl p-8 text-center" data-testid="public-emg-error">
            <AlertTriangle className="h-10 w-10 text-amber-400 mx-auto" />
            <div className="font-display text-2xl mt-3">{err}</div>
            <div className="text-sm text-white/55 mt-2">This share link may have been revoked or never existed.</div>
          </div>
        )}

        {p && (
          <div className="glass-strong rounded-3xl overflow-hidden ring-grad" data-testid="public-emg-card">
            <div className="bg-gradient-to-r from-red-500/25 via-rose-500/10 to-transparent border-b border-white/5 p-6 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-red-500/15 border border-red-400/30 grid place-items-center">
                <ShieldAlert className="h-6 w-6 text-red-300" strokeWidth={1.6} />
              </div>
              <div className="flex-1">
                <div className="label-tag text-red-300/90">Read-only · Emergency</div>
                <div className="font-display text-2xl tracking-tight">{p.full_name}</div>
              </div>
              <span className="text-[10px] uppercase tracking-widest text-emerald-300">PUBLIC</span>
            </div>

            <div className="p-6 grid grid-cols-2 md:grid-cols-3 gap-5">
              <Row k="Blood group" v={p.blood_group || "—"} accent="red" />
              <Row k="Date of birth" v={p.date_of_birth || "—"} />
              <Row k="Gender" v={p.gender || "—"} />
              <Row k="Organ donor" v={p.organ_donor ? "Yes" : "No"} />
              <Row k="Height / Weight" v={`${p.height_cm || "—"}cm / ${p.weight_kg || "—"}kg`} />
              <ListRow k="Allergies" v={p.allergies} accent="red" />
              <ListRow k="Conditions" v={p.conditions} />
              <ListRow k="Medications" v={p.medications} />
            </div>

            <div className="border-t border-white/5 bg-white/[0.025] p-6 flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[200px]">
                <div className="label-tag">Emergency contact</div>
                <div className="font-display text-lg mt-1">{p.emergency_contact_name || "—"}
                  {p.emergency_contact_relation && <span className="text-white/45 font-normal"> · {p.emergency_contact_relation}</span>}
                </div>
              </div>
              {p.emergency_contact_phone && (
                <a href={`tel:${p.emergency_contact_phone}`} className="btn-primary" data-testid="public-emg-call">
                  <Phone className="h-4 w-4" /> {p.emergency_contact_phone}
                </a>
              )}
            </div>
          </div>
        )}

        <div className="mt-8 text-center text-xs text-white/40">
          This page does not require login. The owner may revoke the link at any time.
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
