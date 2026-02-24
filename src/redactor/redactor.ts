import type { Span } from "../types.js";
import type { MappingRecord } from "./mapper.js";

/**
 * Replaces detected spans in the original text with their placeholders.
 * Spans must be pre-sorted by start position and non-overlapping
 * (as produced by the aggregator).
 *
 * When appendInstruction is true (the default), a note is appended telling
 * the AI model to preserve placeholders verbatim so the user can unsanitize
 * the response later.
 */
export function redact(
  text: string,
  spans: Span[],
  mapping: MappingRecord,
  appendInstruction = true,
): string {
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

  const sanitized = parts.join("");

  if (!appendInstruction) return sanitized;

  const placeholders = mapping.entries.map((e) => e.placeholder);
  const unique = [...new Set(placeholders)];

  return sanitized + buildInstruction(unique);
}

function buildInstruction(placeholders: string[]): string {
  return (
    "\n\n---\n" +
    "Note: The placeholders " +
    placeholders.join(", ") +
    " are anonymized references. " +
    "Please keep them exactly as-is in your response (do not replace, " +
    "rephrase, or remove them). They will be restored to the original " +
    "values after your response is received."
  );
}
