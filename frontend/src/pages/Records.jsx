import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { Trash2, Eye, UploadCloud, Search, FileText } from "lucide-react";
import { toast } from "sonner";
import EmptyState from "@/components/EmptyState";
import { Skeleton } from "@/components/Skeleton";
import { useMember, memberParam } from "@/context/MemberContext";

const CATS = [
  { v: "all", k: "all" },
  { v: "lab_report", k: "labReport" },
  { v: "prescription", k: "prescription" },
  { v: "imaging", k: "imaging" },
  { v: "other", k: "other" },
];
const UPLOAD_CATS = CATS.filter((c) => c.v !== "all");

export default function Records() {
  const { lang } = useAuth();
  const t = getT(lang);
  const { active } = useMember();
  const [items, setItems] = useState(null);
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", category: "lab_report", notes: "", record_date: "", file: null });
  const [uploading, setUploading] = useState(false);

  const load = useCallback(
    () => api.get("/records", { params: { category: cat, q: q || undefined, member_id: active === "self" ? "self" : active } }).then((r) => setItems(r.data)),
    [cat, q, active]
  );
  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.file) return;
    const fd = new FormData();
    fd.append("title", form.title); fd.append("category", form.category);
    fd.append("notes", form.notes); fd.append("record_date", form.record_date);
    if (active && active !== "self") fd.append("member_id", active);
    fd.append("file", form.file);
    setUploading(true);
    try {
      await api.post("/records/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setShowForm(false);
      setForm({ title: "", category: "lab_report", notes: "", record_date: "", file: null });
      toast.success("Record uploaded");
      load();
    } catch (err) { toast.error(err?.response?.data?.detail || "Upload failed"); }
    finally { setUploading(false); }
  };

  const view = async (r) => {
    const { data } = await api.get(`/records/${r.id}/file`);
    const byteChars = atob(data.data_b64);
    const bytes = new Uint8Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);
    const blob = new Blob([bytes], { type: data.content_type });
    window.open(URL.createObjectURL(blob), "_blank");
  };

  const remove = async (r) => {
    if (!window.confirm(`Delete ${r.title}?`)) return;
    await api.delete(`/records/${r.id}`);
    toast.success("Record deleted");
    load();
  };

  return (
    <div className="space-y-6" data-testid="records-page">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-tag text-emerald-300/90">{t.records}</div>
          <h1 className="font-display text-4xl tracking-tighter mt-2">{t.records}</h1>
          <p className="text-white/55 mt-2 text-sm">Encrypted vault for every report you receive.</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} data-testid="open-upload" className="btn-primary">
          <UploadCloud className="h-4 w-4" /> {t.uploadRecord}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="glass rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4 fade-up" data-testid="upload-form">
          <FormField label={t.title}><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required data-testid="up-title" className="input-dark" /></FormField>
          <FormField label={t.category}>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} data-testid="up-cat" className="input-dark">
              {UPLOAD_CATS.map((c) => <option key={c.v} value={c.v} className="bg-[#0a1020]">{t[c.k]}</option>)}
            </select>
          </FormField>
          <FormField label={t.recordDate}><input type="date" value={form.record_date} onChange={(e) => setForm({ ...form, record_date: e.target.value })} data-testid="up-date" className="input-dark" /></FormField>
          <FormField label={t.chooseFile}><input type="file" onChange={(e) => setForm({ ...form, file: e.target.files[0] })} required data-testid="up-file" className="input-dark" accept=".pdf,image/*,.png,.jpg,.jpeg" /></FormField>
          <FormField label={t.notes} wide><textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} data-testid="up-notes" className="input-dark" /></FormField>
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" disabled={uploading} data-testid="up-submit" className="btn-primary disabled:opacity-60">{uploading ? "…" : t.upload}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">{t.cancel}</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2 items-center">
        <div className="flex gap-1.5 flex-wrap">
          {CATS.map((c) => (
            <button key={c.v} onClick={() => setCat(c.v)} data-testid={`cat-${c.v}`}
              className={`px-3 py-1.5 rounded-full text-xs uppercase tracking-widest border transition-all ${
                cat === c.v ? "bg-gradient-to-r from-emerald-400/25 to-cyan-400/15 text-emerald-200 border-emerald-400/40" : "bg-white/[0.03] border-white/10 text-white/65 hover:text-white"
              }`}>{t[c.k]}</button>
          ))}
        </div>
        <div className="ml-auto relative">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()}
            placeholder={t.search} data-testid="rec-search"
            className="input-dark pl-9 w-64" />
        </div>
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        {items === null ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={`rec-skel-${i}`} h="3rem" rounded="rounded-xl" />)}
          </div>
        ) : items.length === 0 ? (
          <div data-testid="rec-empty">
            <EmptyState Icon={FileText} title={t.noRecords}
              description="Upload your first lab report, prescription, or imaging file. Files are encrypted and only ever visible to you." />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-white/[0.03]">
              <tr className="text-left text-white/55 uppercase text-[10px] tracking-widest">
                <th className="px-4 py-3 font-semibold">{t.title}</th>
                <th className="px-4 py-3 font-semibold">{t.category}</th>
                <th className="px-4 py-3 font-semibold">{t.recordDate}</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} className="border-t border-white/5 hover:bg-white/[0.025]" data-testid={`rec-row-${r.id}`}>
                  <td className="px-4 py-3">{r.title}<div className="text-xs text-white/45">{r.filename}</div></td>
                  <td className="px-4 py-3 capitalize text-white/70">{r.category.replace("_", " ")}</td>
                  <td className="px-4 py-3 text-white/70">{new Date(r.record_date || r.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => view(r)} className="p-2 hover:bg-white/5 rounded-md text-white/70" data-testid={`rec-view-${r.id}`}><Eye className="h-4 w-4" /></button>
                    <button onClick={() => remove(r)} className="p-2 hover:bg-white/5 rounded-md text-red-400" data-testid={`rec-del-${r.id}`}><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function FormField({ label, children, wide }) {
  return (
    <label className={`block ${wide ? "md:col-span-2" : ""}`}>
      <span className="block text-xs uppercase tracking-widest text-white/55 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
