"use client";
// Creator uploads a UGC video file. Sent as the raw request body with XHR so a slow connection shows real progress.
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export function UgcUpload({
  campaignId,
  replaceId,
  maxMb,
  labels,
}: {
  campaignId: number;
  replaceId?: number; // re-upload a fixed version of this video (the brand asked for changes)
  maxMb: number;
  labels: { file: string; fileHelp: string; note: string; notePh: string; send: string; sending: string; done: string; tooBig: string };
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [pct, setPct] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const f = fileRef.current?.files?.[0];
    if (!f) return;
    if (f.size > maxMb * 1024 * 1024) return setMsg({ ok: false, text: labels.tooBig });
    setMsg(null);
    setPct(0);
    const x = new XMLHttpRequest();
    x.open("POST", replaceId ? `/api/ugc?replace=${replaceId}` : `/api/ugc?campaign=${campaignId}`);
    x.setRequestHeader("content-type", f.type || "video/mp4");
    if (note.trim()) x.setRequestHeader("x-note", encodeURIComponent(note.trim()));
    x.upload.onprogress = (ev) => ev.lengthComputable && setPct(Math.round((ev.loaded / ev.total) * 100));
    x.onload = () => {
      setPct(null);
      let body: { ok?: boolean; error?: string } = {};
      try {
        body = JSON.parse(x.responseText);
      } catch {}
      if (x.status === 200 && body.ok) {
        setMsg({ ok: true, text: labels.done });
        setNote("");
        if (fileRef.current) fileRef.current.value = "";
        router.refresh();
      } else setMsg({ ok: false, text: body.error || `Error ${x.status}` });
    };
    x.onerror = () => {
      setPct(null);
      setMsg({ ok: false, text: "Network error" });
    };
    x.send(f);
  };

  return (
    <form onSubmit={send} className="space-y-3">
      <div>
        <label className="label">{labels.file}</label>
        <input
          ref={fileRef}
          type="file"
          required
          accept="video/mp4,video/quicktime,.mp4,.mov"
          className="w-full text-xs text-muted file:mr-2 file:rounded-full file:border-0 file:bg-panel-2 file:px-3 file:py-1.5 file:text-fg"
        />
        <p className="mt-1.5 text-xs text-muted">{labels.fileHelp}</p>
      </div>
      <div>
        <label className="label">{labels.note}</label>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} placeholder={labels.notePh} className="input" />
      </div>
      {pct !== null && (
        <div className="h-2 overflow-hidden rounded-full bg-panel-2" aria-label={`${pct}%`}>
          <div className="h-full rounded-full bg-lime transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>
      )}
      <button type="submit" disabled={pct !== null} className="btn btn-primary w-full disabled:opacity-60">
        {pct !== null ? `${labels.sending} ${pct}%` : labels.send}
      </button>
      {msg && <p className={`text-xs ${msg.ok ? "text-ok" : "text-rose"}`}>{msg.text}</p>}
    </form>
  );
}
