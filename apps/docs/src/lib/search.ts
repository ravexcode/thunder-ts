import { toPlainText } from "./markdown";

export interface SearchDoc {
  slug: string;
  title: string;
  source: string;
}

export interface SearchHit {
  slug: string;
  title: string;
  snippet: string;
  score: number;
}

/** Small full-text search: every word must match; title hits rank first. */
export function searchDocs(query: string, docs: SearchDoc[], limit = 8): SearchHit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];

  const hits: SearchHit[] = [];
  for (const doc of docs) {
    const title = doc.title.toLowerCase();
    const text = toPlainText(doc.source);
    const lower = text.toLowerCase();
    if (!words.every((w) => title.includes(w) || lower.includes(w))) continue;

    let score = 0;
    for (const w of words) {
      if (title.includes(w)) score += 10;
      score += Math.min(lower.split(w).length - 1, 5);
    }
    const first = lower.indexOf(words[0]);
    const start = Math.max(0, first - 40);
    const snippet = (start > 0 ? "…" : "") + text.slice(start, start + 120).trim() + "…";
    hits.push({ slug: doc.slug, title: doc.title, snippet, score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
