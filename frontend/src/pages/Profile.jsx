import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { Save } from "lucide-react";

export default function Profile() {
  const { lang } = useAuth();
  const t = getT(lang);
  const [p, setP] = useState({});
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/profile").then((r) => setP(r.data || {})).finally(() => setLoading(false));
  }, []);

  const set = (k) => (v) => setP({ ...p, [k]: v });
  const setList = (k) => (v) => setP({ ...p, [k]: v.split(",").map((s) => s.trim()).filter(Boolean) });

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      ...p,
      height_cm: p.height_cm ? Number(p.height_cm) : null,
      weight_kg: p.weight_kg ? Number(p.weight_kg) : null,
    };
    const { data } = await api.put("/profile", payload);
    setP(data);
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  if (loading) return <div className="text-muted-foreground">…</div>;

  return (
    <form onSubmit={save} className="space-y-6 max-w-4xl" data-testid="profile-form">
      <div>
        <div className="label-tag text-muted-foreground">{t.profile}</div>
        <h1 className="font-heading text-4xl tracking-tighter mt-1">{t.editProfile}</h1>
      </div>

      <Section title="Personal">
        <Field label={t.fullName} value={p.full_name} onChange={set("full_name")} tid="prof-name" />
        <Field label={t.dob} type="date" value={p.date_of_birth} onChange={set("date_of_birth")} tid="prof-dob" />
        <Select label={t.gender} value={p.gender} onChange={set("gender")} tid="prof-gender"
          options={["", "Male", "Female", "Other", "Prefer not to say"]} />
        <Select label={t.bloodGroup} value={p.blood_group} onChange={set("blood_group")} tid="prof-blood"
          options={["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]} />
        <Field label={t.height} type="number" value={p.height_cm ?? ""} onChange={set("height_cm")} tid="prof-height" />
        <Field label={t.weight} type="number" value={p.weight_kg ?? ""} onChange={set("weight_kg")} tid="prof-weight" />
        <Field label={t.phone} value={p.phone} onChange={set("phone")} tid="prof-phone" />
        <Field label={t.address} value={p.address} onChange={set("address")} tid="prof-address" />
      </Section>

      <Section title="Medical">
        <Field label={t.allergies} value={(p.allergies || []).join(", ")} onChange={setList("allergies")} tid="prof-allergies" wide />
        <Field label={t.conditions} value={(p.conditions || []).join(", ")} onChange={setList("conditions")} tid="prof-conditions" wide />
        <Field label={t.medications} value={(p.medications || []).join(", ")} onChange={setList("medications")} tid="prof-meds" wide />
      </Section>

      <Section title="Emergency">
        <Field label={t.emergencyName} value={p.emergency_contact_name} onChange={set("emergency_contact_name")} tid="prof-ec-name" />
        <Field label={t.emergencyPhone} value={p.emergency_contact_phone} onChange={set("emergency_contact_phone")} tid="prof-ec-phone" />
        <Field label={t.emergencyRelation} value={p.emergency_contact_relation} onChange={set("emergency_contact_relation")} tid="prof-ec-rel" />
        <label className="flex items-center gap-2 mt-2">
          <input type="checkbox" checked={!!p.organ_donor} onChange={(e) => set("organ_donor")(e.target.checked)} data-testid="prof-organ" />
          <span className="text-sm">{t.organDonor}</span>
        </label>
      </Section>

      <Section title={t.notes}>
        <textarea
          value={p.notes || ""} onChange={(e) => set("notes")(e.target.value)}
          rows={4} data-testid="prof-notes"
          className="md:col-span-2 w-full px-3 py-2 border border-border rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-forest"
        />
      </Section>

      <div className="flex items-center gap-3">
        <button type="submit" className="px-5 py-2.5 rounded-md bg-forest text-white btn-lift inline-flex items-center gap-2" data-testid="prof-save">
          <Save className="h-4 w-4" /> {t.save}
        </button>
        {saved && <span className="text-sm text-forest" data-testid="prof-saved">✓ {t.profileSaved}</span>}
      </div>
    </form>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white border border-border rounded-lg p-6">
      <div className="label-tag text-muted-foreground mb-4">{title}</div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>
    </div>
  );
}
function Field({ label, value, onChange, type = "text", tid, wide }) {
  return (
    <label className={`block ${wide ? "md:col-span-2" : ""}`}>
      <span className="block text-sm mb-1.5">{label}</span>
      <input
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        data-testid={tid}
        className="w-full px-3 py-2 border border-border rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-forest"
      />
    </label>
  );
}
function Select({ label, value, onChange, options, tid }) {
  return (
    <label className="block">
      <span className="block text-sm mb-1.5">{label}</span>
      <select
        value={value || ""} onChange={(e) => onChange(e.target.value)}
        data-testid={tid}
        className="w-full px-3 py-2 border border-border rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-forest"
      >
        {options.map((o) => <option key={o} value={o}>{o || "—"}</option>)}
      </select>
    </label>
  );
}
