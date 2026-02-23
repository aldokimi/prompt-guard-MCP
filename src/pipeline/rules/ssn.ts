import type { Detector } from "../detector.js";
import type { DetectionResult, Span } from "../../types.js";

// US Social Security Numbers: 123-45-6789 or 123 45 6789
const SSN_RE = /\b(\d{3})[-\s](\d{2})[-\s](\d{4})\b/g;

export class SSNDetector implements Detector {
  readonly name = "ssn";

  detect(text: string): DetectionResult {
    const spans: Span[] = [];

    for (const match of text.matchAll(SSN_RE)) {
      const [full, area, group] = match;

      // SSNs cannot start with 000, 666, or 900-999
      const areaNum = parseInt(area, 10);
      if (areaNum === 0 || areaNum === 666 || areaNum >= 900) continue;

      // Group number cannot be 00
      if (parseInt(group, 10) === 0) continue;

      spans.push({
        start: match.index!,
        end: match.index! + full.length,
        entityType: "SSN",
        text: full,
        source: this.name,
        confidence: 0.95,
      });
    }

    return { spans };
  }
}
