// Pure helpers for campaign source links and required caption tags (no DB import: safe anywhere).

/** All source links of a campaign, first one first. */
export function campaignSources(c: { source_url: string; extra_sources?: string | null }): string[] {
  return [c.source_url, ...(c.extra_sources ?? "").split("\n")].map((x) => x.trim()).filter(Boolean);
}
/** Normalise a brand's tag input to unique "@x" / "#x" tokens (max 5). */
export function parseCaptionTags(raw: string): string[] {
  const out: string[] = [];
  for (const tok of raw.split(/[\s,]+/)) {
    const m = /^([@#])([\p{L}\p{M}\p{N}_.]{1,40})$/u.exec(tok.trim());
    if (m && !out.some((o) => o.toLowerCase() === (m[1] + m[2]).toLowerCase())) out.push(m[1] + m[2]);
  }
  return out.slice(0, 5);
}
/** Required tags that a caption does not contain (case-insensitive). Empty = all present, or nothing required. */
export function missingCaptionTags(tagsCsv: string, caption: string | null | undefined): string[] {
  const tags = tagsCsv.split(/\s+/).filter(Boolean);
  if (!tags.length || caption == null) return [];
  const cap = caption.toLowerCase();
  return tags.filter((t) => !cap.includes(t.toLowerCase()));
}

/** <img> src for a campaign cover: example covers are public paths, uploaded ones go through /api/covers. */
export function coverSrc(cover: string | null | undefined): string | null {
  if (!cover) return null;
  return cover.startsWith("/") ? cover : `/api/covers/${cover}`;
}
