import React, { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { Send, Sparkles, Plus, Paperclip, AlertTriangle } from "lucide-react";

function uid() { return Math.random().toString(36).slice(2, 10); }

export default function Assistant() {
  const { lang } = useAuth();
  const t = getT(lang);
  const [sessionId, setSessionId] = useState(() => localStorage.getItem("hid_ai_session") || uid());
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [context, setContext] = useState("");
  const [showCtx, setShowCtx] = useState(false);
  const [sending, setSending] = useState(false);
  const scrollerRef = useRef(null);

  useEffect(() => { localStorage.setItem("hid_ai_session", sessionId); api.get(`/ai/history/${sessionId}`).then((r) => setMessages(r.data)); }, [sessionId]);
  useEffect(() => { scrollerRef.current?.scrollTo(0, scrollerRef.current.scrollHeight); }, [messages, sending]);

  const newChat = () => { setMessages([]); setSessionId(uid()); };

  const send = async (e) => {
    e?.preventDefault();
    if (!input.trim() || sending) return;
    const userMsg = { role: "user", content: input, id: uid() };
    setMessages((m) => [...m, userMsg]);
    const message = input; setInput(""); setSending(true);
    try {
      const { data } = await api.post("/ai/chat", { session_id: sessionId, message, language: lang, context });
      setMessages((m) => [...m, { role: "assistant", content: data.reply, id: uid() }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "assistant", content: `⚠️ ${err?.response?.data?.detail || "AI failed"}`, id: uid() }]);
    } finally { setSending(false); }
  };

  const suggestions = [
    "Explain a CBC blood test in simple words",
    "What does HbA1c 6.8 mean?",
    "How do I take Metformin 500mg safely?",
    "मेरी रिपोर्ट हिन्दी में समझाइए",
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)]" data-testid="assistant-page">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <div className="label-tag text-emerald-300/90 inline-flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5" /> AI · GPT-5.2 · Multilingual</div>
          <h1 className="font-display text-4xl tracking-tighter mt-2">{t.assistant}</h1>
        </div>
        <button onClick={newChat} className="btn-ghost text-sm" data-testid="ai-new-chat"><Plus className="h-4 w-4" /> {t.newChat}</button>
      </div>

      <div ref={scrollerRef} className="flex-1 overflow-y-auto glass rounded-2xl p-4 md:p-5 space-y-3" data-testid="ai-messages">
        {messages.length === 0 && (
          <div className="text-center py-10 max-w-xl mx-auto">
            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-400/30 to-cyan-400/20 border border-emerald-400/30 grid place-items-center mx-auto">
              <Sparkles className="h-6 w-6 text-emerald-300" />
            </div>
            <div className="font-display text-2xl mt-4">Ask Health-ID Assistant</div>
            <div className="text-sm text-white/55 mt-2 flex items-start gap-2 justify-center">
              <AlertTriangle className="h-4 w-4 text-amber-400 mt-0.5" />
              <span>{t.disclaimer}</span>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => setInput(s)} data-testid={`ai-sugg-${i}`}
                  className="text-xs px-3 py-2 rounded-full glass hover:border-emerald-400/30 transition">{s}</button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id || m.created_at} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 whitespace-pre-wrap text-sm leading-relaxed ${m.role === "user" ? "bubble-user" : "bubble-ai"}`} data-testid={`msg-${m.role}`}>{m.content}</div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="bubble-ai rounded-2xl px-4 py-2.5 text-sm inline-flex items-center gap-2" data-testid="ai-typing">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" /> {t.thinking}
            </div>
          </div>
        )}
      </div>

      <form onSubmit={send} className="mt-3 space-y-2">
        {showCtx && (
          <textarea value={context} onChange={(e) => setContext(e.target.value)} rows={3} placeholder={t.pasteReport}
            data-testid="ai-context" className="input-dark text-sm" />
        )}
        <div className="flex gap-2">
          <button type="button" onClick={() => setShowCtx(!showCtx)} className="px-3 rounded-full border border-white/10 bg-white/[0.04] hover:bg-white/[0.08]" data-testid="ai-toggle-ctx" title="Add report context">
            <Paperclip className="h-4 w-4" />
          </button>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.askPlaceholder} data-testid="ai-input"
            className="input-dark flex-1" />
          <button type="submit" disabled={sending || !input.trim()} data-testid="ai-send" className="btn-primary disabled:opacity-50">
            <Send className="h-4 w-4" /> {t.send}
          </button>
        </div>
      </form>
    </div>
  );
}
