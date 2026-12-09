"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";

// Help chat (AI). Floating button bottom-right; the panel streams answers from /api/chat.
// History lives in sessionStorage only (gone when the tab closes); nothing is stored server-side.
type Msg = { role: "user" | "assistant"; content: string };
export type ChatLabels = {
  open: string;
  title: string;
  sub: string;
  hello: string;
  placeholder: string;
  send: string;
  close: string;
  note: string;
  suggestions: string[];
};

const KEY = "sc-chat";

// Answers are plain text; light formatting only: links, **bold**, "- " bullets.
function Rich({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, i) => {
        const bullet = /^\s*[-•*]\s+/.test(line);
        const body = line.replace(/^\s*[-•*]\s+/, "");
        const parts = body.split(/(https?:\/\/[^\s)]+|\*\*[^*]+\*\*)/g).filter(Boolean);
        const content = parts.map((p, j) =>
          /^https?:\/\//.test(p) ? (
            <a key={j} href={p.replace(/[.,]$/, "")} className="break-all font-semibold text-lime underline underline-offset-2" target={p.includes("shalclip.com") ? undefined : "_blank"} rel="noopener noreferrer">
              {p.replace(/^https?:\/\/(www\.)?/, "").replace(/[.,]$/, "")}
            </a>
          ) : p.startsWith("**") ? (
            <strong key={j}>{p.slice(2, -2)}</strong>
          ) : (
            <span key={j}>{p}</span>
          ),
        );
        if (!line.trim()) return <div key={i} className="h-2" />;
        return bullet ? (
          <div key={i} className="flex gap-2">
            <span className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-current opacity-60" />
            <span>{content}</span>
          </div>
        ) : (
          <div key={i}>{content}</div>
        );
      })}
    </>
  );
}

export function ChatWidget({ lang, labels }: { lang: string; labels: ChatLabels }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) || "[]");
      if (Array.isArray(saved)) setMsgs(saved.slice(-30));
    } catch {}
  }, []);
  useEffect(() => {
    if (!busy) try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-30))); } catch {}
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [msgs, busy]);
  useEffect(() => {
    if (open) box.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);

  if (path.startsWith("/admin")) return null;

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs([...next, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: next, lang }) });
      const reader = res.body?.getReader();
      const dec = new TextDecoder();
      let acc = "";
      if (!reader) acc = await res.text();
      else
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          acc += dec.decode(value, { stream: true });
          setMsgs([...next, { role: "assistant", content: acc }]);
        }
      setMsgs([...next, { role: "assistant", content: acc.trim() || "…" }]);
    } catch {
      setMsgs([...next, { role: "assistant", content: lang === "en" ? "Connection problem. Please try again." : "အင်တာနက် ချိတ်ဆက်မှု ပြဿနာ ရှိနေပါတယ်။ ထပ်စမ်းပေးပါ။" }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* launcher */}
      <button
        type="button"
        aria-label={open ? labels.close : labels.open}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`chat-fab fixed bottom-4 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-[0_18px_40px_-12px_rgba(212,55,10,.65)] [background:var(--grad)] sm:bottom-6 sm:right-6 ${open ? "max-sm:hidden" : ""}`}
      >
        <span className={`absolute transition-[opacity,rotate,scale] duration-300 ease-[cubic-bezier(.16,1,.3,1)] ${open ? "rotate-90 scale-50 opacity-0" : ""}`}>
          <Icon name="comment" className="h-6 w-6" />
        </span>
        <span className={`absolute text-[26px] leading-none transition-[opacity,rotate,scale] duration-300 ease-[cubic-bezier(.16,1,.3,1)] ${open ? "" : "-rotate-90 scale-50 opacity-0"}`} aria-hidden>
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </span>
      </button>

      {/* panel */}
      <div
        role="dialog"
        aria-label={labels.title}
        inert={!open}
        className={`chat-panel fixed inset-x-0 bottom-0 z-40 flex h-[min(620px,88dvh)] flex-col overflow-hidden rounded-t-[20px] border border-line bg-panel text-fg shadow-[0_30px_80px_-20px_rgba(5,8,15,.55)] sm:inset-x-auto sm:bottom-24 sm:right-6 sm:h-[min(600px,calc(100dvh-8rem))] sm:w-[380px] sm:rounded-[20px] ${
          open ? "" : "pointer-events-none translate-y-4 scale-[.97] opacity-0"
        }`}
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white [background:var(--grad)]">
            <Icon name="comment" className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-semibold">{labels.title}</div>
            <div className="flex items-center gap-1.5 text-[12px] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-ok" />
              {labels.sub}
            </div>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label={labels.close} className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-panel-2 hover:text-fg">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <div ref={list} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-[14px] leading-relaxed" aria-live="polite">
          <div className="max-w-[88%] rounded-[16px] rounded-tl-[6px] bg-panel-2 px-3.5 py-2.5">{labels.hello}</div>
          {msgs.length === 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {labels.suggestions.map((s) => (
                <button key={s} type="button" onClick={() => ask(s)} className="chat-chip rounded-full border border-line px-3 py-1.5 text-left text-[13px] hover:border-lime/60 hover:text-lime">
                  {s}
                </button>
              ))}
            </div>
          )}
          {msgs.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="chat-in ml-auto max-w-[85%] whitespace-pre-wrap rounded-[16px] rounded-tr-[6px] bg-fg px-3.5 py-2.5 text-page">{m.content}</div>
            ) : (
              <div key={i} className="chat-in max-w-[88%] rounded-[16px] rounded-tl-[6px] bg-panel-2 px-3.5 py-2.5">
                {m.content ? <Rich text={m.content} /> : <span className="chat-dots inline-flex gap-1 py-1.5"><i /><i /><i /></span>}
              </div>
            ),
          )}
        </div>

        <form
          className="border-t border-line p-3"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <div className="flex items-end gap-2 rounded-[14px] border border-line bg-page px-3 py-2 focus-within:border-lime/60">
            <textarea
              ref={box}
              rows={1}
              maxLength={800}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  ask(input);
                }
              }}
              placeholder={labels.placeholder}
              className="max-h-28 min-h-[24px] flex-1 resize-none bg-transparent py-0.5 text-[14px] outline-none focus-visible:outline-none placeholder:text-muted [field-sizing:content]"
            />
            <button type="submit" disabled={busy || !input.trim()} aria-label={labels.send} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition-opacity [background:var(--grad)] disabled:opacity-40">
              <Icon name="arrow" className="h-4 w-4 -rotate-90" />
            </button>
          </div>
          <p className="mt-2 px-1 text-[11px] leading-snug text-muted">{labels.note}</p>
        </form>
      </div>
    </>
  );
}
