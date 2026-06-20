import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { Trash2, Eye, UploadCloud, Search } from "lucide-react";

const CATS = [
  { v: "all", k: "all" },
  { v: "lab_report", k: "labReport" },
  { v: "prescription", k: "prescription" },
  { v: "imaging", k: "imaging" },
  { v: "other", k: "other" },
];

export default function Records() {
  const { lang } = useAuth();
  const t = getT(lang);
  const [items, setItems] = useState([]);
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", category: "lab_report", notes: "", record_date: "", file: null });
  const [uploading, setUploading] = useState(false);

  const load = () => {
    api.get("/records", { params: { category: cat, q: q || undefined } }).then((r) => setItems(r.data));
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [cat]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.file) return;
    const fd = new FormData();
    fd.append("title", form.title);
    fd.append("category", form.category);
    fd.append("notes", form.notes);
    fd.append("record_date", form.record_date);
    fd.append("file", form.file);
    setUploading(true);
    try {
      await api.post("/records/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setShowForm(false);
      setForm({ title: "", category: "lab_report", notes: "", record_date: "", file: null });
      load();
    } finally { setUploading(false); }
  };

  const view = async (r) => {
    const { data } = await api.get(`/records/${r.id}/file`);
    const byteChars = atob(data.data_b64);
    const bytes = new Uint8Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i);
    const blob = new Blob([bytes], { type: data.content_type });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  };

  const remove = async (r) => {
    if (!window.confirm(`Delete ${r.title}?`)) return;
    await api.delete(`/records/${r.id}`);
    load();
  };

  return (
    <div className="space-y-6" data-testid="records-page">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-tag text-muted-foreground">{t.records}</div>
          <h1 className="font-heading text-4xl tracking-tighter mt-1">{t.records}</h1>
        </div>
        <button onClick={() => setShowForm(!showForm)} data-testid="open-upload"
          className="px-5 py-2.5 rounded-md bg-forest text-white btn-lift inline-flex items-center gap-2">
          <UploadCloud className="h-4 w-4" /> {t.uploadRecord}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="bg-white border border-border rounded-lg p-6 grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="upload-form">
          <label className="block">
            <span className="block text-sm mb-1.5">{t.title}</span>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required data-testid="up-title"
              className="w-full px-3 py-2 border border-border rounded-md bg-white" />
          </label>
          <label className="block">
            <span className="block text-sm mb-1.5">{t.category}</span>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} data-testid="up-cat"
              className="w-full px-3 py-2 border border-border rounded-md bg-white">
              {CATS.filter((c) => c.v !== "all").map((c) => <option key={c.v} value={c.v}>{t[c.k]}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block text-sm mb-1.5">{t.recordDate}</span>
            <input type="date" value={form.record_date} onChange={(e) => setForm({ ...form, record_date: e.target.value })} data-testid="up-date"
              className="w-full px-3 py-2 border border-border rounded-md bg-white" />
          </label>
          <label className="block">
            <span className="block text-sm mb-1.5">{t.chooseFile}</span>
            <input type="file" onChange={(e) => setForm({ ...form, file: e.target.files[0] })} required data-testid="up-file"
              className="w-full text-sm" accept=".pdf,image/*,.png,.jpg,.jpeg" />
          </label>
          <label className="block md:col-span-2">
            <span className="block text-sm mb-1.5">{t.notes}</span>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} data-testid="up-notes"
              className="w-full px-3 py-2 border border-border rounded-md bg-white" />
          </label>
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" disabled={uploading} data-testid="up-submit"
              className="px-5 py-2.5 rounded-md bg-forest text-white btn-lift disabled:opacity-60">{uploading ? "…" : t.upload}</button>
            <button type="button" onClick={() => setShowForm(false)}
              className="px-5 py-2.5 rounded-md border border-border">{t.cancel}</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2 items-center">
        <div className="flex gap-1.5 flex-wrap">
          {CATS.map((c) => (
            <button key={c.v} onClick={() => setCat(c.v)} data-testid={`cat-${c.v}`}
              className={`px-3 py-1.5 rounded-md text-sm border transition-all ${
                cat === c.v ? "bg-forest text-white border-forest" : "bg-white border-border hover:bg-sand"
              }`}>{t[c.k]}</button>
          ))}
        </div>
        <div className="ml-auto relative">
          <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()}
            placeholder={t.search} data-testid="rec-search"
            className="pl-8 pr-3 py-2 border border-border rounded-md bg-white text-sm w-64" />
        </div>
      </div>

      <div className="bg-white border border-border rounded-lg overflow-hidden">
        {items.length === 0 ? (
          <div className="p-10 text-center text-muted-foreground" data-testid="rec-empty">{t.noRecords}</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-sand/60">
              <tr className="text-left">
                <th className="px-4 py-3 font-medium">{t.title}</th>
                <th className="px-4 py-3 font-medium">{t.category}</th>
                <th className="px-4 py-3 font-medium">{t.recordDate}</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} className="border-t border-border hover:bg-sage/20" data-testid={`rec-row-${r.id}`}>
                  <td className="px-4 py-3">{r.title}<div className="text-xs text-muted-foreground">{r.filename}</div></td>
                  <td className="px-4 py-3 capitalize">{r.category.replace("_", " ")}</td>
                  <td className="px-4 py-3">{new Date(r.record_date || r.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => view(r)} className="p-2 hover:bg-sand rounded-md" data-testid={`rec-view-${r.id}`}><Eye className="h-4 w-4" /></button>
                    <button onClick={() => remove(r)} className="p-2 hover:bg-sand rounded-md text-terracotta" data-testid={`rec-del-${r.id}`}><Trash2 className="h-4 w-4" /></button>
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
