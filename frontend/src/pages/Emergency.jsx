import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { ShieldAlert, Phone, Printer } from "lucide-react";

export default function Emergency() {
  const { lang, user } = useAuth();
  const t = getT(lang);
  const [p, setP] = useState({});
  useEffect(() => { api.get("/profile").then((r) => setP(r.data || {})); }, []);

  return (
    <div className="space-y-6" data-testid="emergency-page">
      <div>
        <div className="label-tag text-muted-foreground">{t.emergency}</div>
        <h1 className="font-heading text-4xl tracking-tighter mt-1">{t.emergencyTitle}</h1>
        <p className="text-sm text-muted-foreground mt-2">{t.emergencyHint}</p>
      </div>

      <div className="max-w-2xl rounded-xl overflow-hidden border-2 border-terracotta bg-white print:border-black">
        <div className="bg-terracotta text-white p-5 flex items-center gap-3">
          <ShieldAlert className="h-7 w-7" strokeWidth={1.5} />
          <div>
            <div className="label-tag opacity-80">Health-ID · Emergency</div>
            <div className="font-heading text-2xl tracking-tight">{p.full_name || user?.full_name}</div>
          </div>
        </div>
        <div className="p-6 grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          <Row k={t.bloodGroup} v={p.blood_group || "—"} highlight />
          <Row k={t.dob} v={p.date_of_birth || "—"} />
          <Row k={t.gender} v={p.gender || "—"} />
          <Row k={t.phone} v={p.phone || "—"} />
          <Row k={t.organDonor} v={p.organ_donor ? "Yes" : "No"} />
          <Row k="Height/Weight" v={`${p.height_cm || "—"}cm / ${p.weight_kg || "—"}kg`} />
          <ListRow k={t.allergies} v={p.allergies} highlight />
          <ListRow k={t.conditions} v={p.conditions} />
          <ListRow k={t.medications} v={p.medications} />
        </div>
        <div className="border-t border-border p-6 bg-sand/40">
          <div className="label-tag text-muted-foreground mb-2">Emergency contact</div>
          <div className="font-medium text-lg">{p.emergency_contact_name || "—"}
            {p.emergency_contact_relation && <span className="text-muted-foreground font-normal"> · {p.emergency_contact_relation}</span>}
          </div>
          {p.emergency_contact_phone && (
            <a href={`tel:${p.emergency_contact_phone}`} className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-forest text-white btn-lift" data-testid="emg-call">
              <Phone className="h-4 w-4" /> {p.emergency_contact_phone}
            </a>
          )}
        </div>
      </div>

      <button onClick={() => window.print()} className="px-4 py-2 rounded-md border border-border inline-flex items-center gap-2" data-testid="emg-print">
        <Printer className="h-4 w-4" /> Print card
      </button>
    </div>
  );
}

function Row({ k, v, highlight }) {
  return (
    <div>
      <div className="label-tag text-muted-foreground">{k}</div>
      <div className={`mt-1 font-medium ${highlight ? "text-terracotta text-lg" : ""}`}>{v}</div>
    </div>
  );
}
function ListRow({ k, v, highlight }) {
  const arr = Array.isArray(v) ? v : [];
  return (
    <div className="col-span-2 md:col-span-3">
      <div className="label-tag text-muted-foreground">{k}</div>
      <div className={`mt-1 ${highlight ? "text-terracotta" : ""}`}>
        {arr.length ? arr.map((x, i) => <span key={i} className="inline-block px-2 py-0.5 rounded-md bg-sand mr-1.5 mb-1 text-sm">{x}</span>) : <span className="text-muted-foreground text-sm">—</span>}
      </div>
    </div>
  );
}
