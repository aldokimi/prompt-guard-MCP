import type { Detector } from "../detector.js";
import type { DetectionResult, Span } from "../../types.js";

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

export class EmailDetector implements Detector {
  readonly name = "email";

  detect(text: string): DetectionResult {
    const spans: Span[] = [];

    for (const match of text.matchAll(EMAIL_RE)) {
      spans.push({
        start: match.index!,
        end: match.index! + match[0].length,
        entityType: "EMAIL",
        text: match[0],
        source: this.name,
        confidence: 0.95,
      });
    }

    return { spans };
  }
}
