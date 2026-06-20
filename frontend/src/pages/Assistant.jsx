import React, { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getT } from "@/i18n";
import { Send, Sparkles, Plus } from "lucide-react";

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

  useEffect(() => { localStorage.setItem("hid_ai_session", sessionId); loadHistory(); /* eslint-disable-next-line */ }, [sessionId]);
  useEffect(() => { scrollerRef.current?.scrollTo(0, scrollerRef.current.scrollHeight); }, [messages, sending]);

  const loadHistory = () => {
    api.get(`/ai/history/${sessionId}`).then((r) => setMessages(r.data));
  };

  const newChat = () => {
    const ns = uid();
    setMessages([]);
    setSessionId(ns);
  };

  const send = async (e) => {
    e?.preventDefault();
    if (!input.trim() || sending) return;
    const userMsg = { role: "user", content: input, id: uid(), created_at: new Date().toISOString() };
    setMessages((m) => [...m, userMsg]);
    const message = input;
    setInput("");
    setSending(true);
    try {
      const { data } = await api.post("/ai/chat", {
        session_id: sessionId,
        message,
        language: lang,
        context: context || "",
      });
      setMessages((m) => [...m, { role: "assistant", content: data.reply, id: uid() }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", content: `⚠️ ${e?.response?.data?.detail || "AI failed"}`, id: uid() }]);
    } finally { setSending(false); }
  };

  const suggestions = [
    "Explain a CBC blood test in simple words",
    "What does HbA1c 6.8 mean?",
    "How do I take Metformin 500mg safely?",
    "मेरी रिपोर्ट हिन्दी में समझाइए",
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]" data-testid="assistant-page">
      <div className="flex items-end justify-between flex-wrap gap-3 mb-4">
        <div>
          <div className="label-tag text-muted-foreground inline-flex items-center gap-1"><Sparkles className="h-3 w-3" /> AI · GPT-5.2</div>
          <h1 className="font-heading text-4xl tracking-tighter mt-1">{t.assistant}</h1>
        </div>
        <button onClick={newChat} className="text-sm px-3 py-2 rounded-md border border-border bg-white btn-lift inline-flex items-center gap-1" data-testid="ai-new-chat">
          <Plus className="h-4 w-4" /> {t.newChat}
        </button>
      </div>

      <div ref={scrollerRef} className="flex-1 overflow-y-auto bg-white border border-border rounded-lg p-4 space-y-3" data-testid="ai-messages">
        {messages.length === 0 && (
          <div className="text-center py-10">
            <Sparkles className="h-8 w-8 mx-auto text-forest mb-3" strokeWidth={1.5} />
            <div className="font-heading text-xl">Ask Health-ID Assistant</div>
            <div className="text-sm text-muted-foreground mt-1 mb-4">{t.disclaimer}</div>
            <div className="flex flex-wrap justify-center gap-2 max-w-xl mx-auto">
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => setInput(s)} data-testid={`ai-sugg-${i}`}
                  className="text-xs px-3 py-1.5 rounded-full border border-border bg-sand hover:bg-sage/40">{s}</button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id || m.created_at} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-lg px-4 py-2.5 whitespace-pre-wrap text-sm leading-relaxed ${
              m.role === "user" ? "bubble-user" : "bubble-ai"
            }`} data-testid={`msg-${m.role}`}>{m.content}</div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="bubble-ai rounded-lg px-4 py-2.5 text-sm" data-testid="ai-typing">{t.thinking}</div>
          </div>
        )}
      </div>

      <form onSubmit={send} className="mt-3 space-y-2">
        {showCtx && (
          <textarea
            value={context} onChange={(e) => setContext(e.target.value)} rows={3} placeholder={t.pasteReport}
            data-testid="ai-context"
            className="w-full px-3 py-2 border border-border rounded-md bg-white text-sm"
          />
        )}
        <div className="flex gap-2">
          <button type="button" onClick={() => setShowCtx(!showCtx)} className="px-3 py-2 rounded-md border border-border text-sm" data-testid="ai-toggle-ctx">📎</button>
          <input
            value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.askPlaceholder}
            data-testid="ai-input"
            className="flex-1 px-4 py-3 border border-border rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-forest"
          />
          <button type="submit" disabled={sending || !input.trim()} data-testid="ai-send"
            className="px-5 py-3 rounded-md bg-forest text-white btn-lift inline-flex items-center gap-2 disabled:opacity-50">
            <Send className="h-4 w-4" /> {t.send}
          </button>
        </div>
      </form>
    </div>
  );
}
