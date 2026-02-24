import type { Span } from "../types.js";

/**
 * Merges overlapping spans. When spans overlap, the result keeps the
 * widest boundaries and uses the entity type / metadata from the
 * highest-confidence detection.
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
      // Overlapping: keep widest boundaries, prefer higher confidence metadata
      const mergedStart = Math.min(last.start, current.start);
      const mergedEnd = Math.max(last.end, current.end);
      const winner = current.confidence > last.confidence ? current : last;

      merged[merged.length - 1] = {
        ...winner,
        start: mergedStart,
        end: mergedEnd,
        text: winner.text,
      };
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
