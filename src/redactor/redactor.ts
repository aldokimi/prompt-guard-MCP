import type { Span } from "../types.js";
import type { MappingRecord } from "./mapper.js";

/**
 * Replaces detected spans in the original text with their placeholders.
 * Spans must be pre-sorted by start position and non-overlapping
 * (as produced by the aggregator).
 */
export function redact(text: string, spans: Span[], mapping: MappingRecord): string {
  if (spans.length === 0) return text;

  const parts: string[] = [];
  let cursor = 0;

  for (let i = 0; i < spans.length; i++) {
    const span = spans[i];
    const entry = mapping.entries[i];

    parts.push(text.slice(cursor, span.start));
    parts.push(entry.placeholder);
    cursor = span.end;
  }

  parts.push(text.slice(cursor));
  return parts.join("");
}
