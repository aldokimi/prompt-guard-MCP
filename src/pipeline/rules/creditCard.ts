import type { Detector } from "../detector.js";
import type { DetectionResult, Span } from "../../types.js";

// Matches 13-19 digit numbers with optional separators
const CC_RE = /\b(\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{1,7})\b/g;

function luhnCheck(num: string): boolean {
  const digits = num.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let alternate = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }

  return sum % 10 === 0;
}

export class CreditCardDetector implements Detector {
  readonly name = "creditCard";

  detect(text: string): DetectionResult {
    const spans: Span[] = [];

    for (const match of text.matchAll(CC_RE)) {
      const raw = match[0];
      if (!luhnCheck(raw)) continue;

      spans.push({
        start: match.index!,
        end: match.index! + raw.length,
        entityType: "CREDIT_CARD",
        text: raw,
        source: this.name,
        confidence: 0.95,
      });
    }

    return { spans };
  }
}
