import type { Detector } from "../detector.js";
import type { DetectionResult, Span } from "../../types.js";

// Matches common phone formats: +1-234-567-8901, (234) 567-8901, 234.567.8901, etc.
const PHONE_RE = /(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]?\d{3}[-.\s]?\d{4}\b/g;

export class PhoneDetector implements Detector {
  readonly name = "phone";

  detect(text: string): DetectionResult {
    const spans: Span[] = [];

    for (const match of text.matchAll(PHONE_RE)) {
      const raw = match[0].trim();
      const digitsOnly = raw.replace(/\D/g, "");

      if (digitsOnly.length < 10 || digitsOnly.length > 11) continue;

      spans.push({
        start: match.index!,
        end: match.index! + raw.length,
        entityType: "PHONE",
        text: raw,
        source: this.name,
        confidence: 0.9,
      });
    }

    return { spans };
  }
}
