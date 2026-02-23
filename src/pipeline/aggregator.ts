import type { Span } from "../types.js";

/**
 * Merges overlapping spans, keeping the one with higher confidence.
 * Spans are sorted by start position, then by length (longer first).
 */
export function aggregateSpans(spans: Span[]): Span[] {
  if (spans.length === 0) return [];

  const sorted = [...spans].sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    return (b.end - b.start) - (a.end - a.start);
  });

  const merged: Span[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i];
    const last = merged[merged.length - 1];

    if (current.start < last.end) {
      if (current.confidence > last.confidence) {
        merged[merged.length - 1] = current;
      }
    } else {
      merged.push(current);
    }
  }

  return merged;
}

export function filterAllowlisted(spans: Span[], allowlist: string[]): Span[] {
  if (allowlist.length === 0) return spans;
  const lower = new Set(allowlist.map((w) => w.toLowerCase()));
  return spans.filter((s) => !lower.has(s.text.toLowerCase()));
}
