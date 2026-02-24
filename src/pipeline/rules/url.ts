import type { Detector } from "../detector.js";
import type { DetectionResult, Span } from "../../types.js";

// Matches URLs with common protocols
const URL_RE = /https?:\/\/[^\s<>'")\]]+/gi;

// Common public domains that are generally safe (not sensitive)
const PUBLIC_DOMAINS = new Set([
  "google.com", "github.com", "stackoverflow.com", "wikipedia.org",
  "npmjs.com", "developer.mozilla.org", "w3.org", "youtube.com",
]);

function extractDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export class UrlDetector implements Detector {
  readonly name = "url";

  detect(text: string): DetectionResult {
    const spans: Span[] = [];

    for (const match of text.matchAll(URL_RE)) {
      const raw = match[0].replace(/[.,;:!?)]+$/, "");
      const domain = extractDomain(raw);

      const isPublic = PUBLIC_DOMAINS.has(domain);

      // Only flag non-public URLs as they likely point to internal resources
      if (!isPublic) {
        spans.push({
          start: match.index!,
          end: match.index! + raw.length,
          entityType: "URL",
          text: raw,
          source: this.name,
          confidence: 0.7,
        });
      }
    }

    return { spans };
  }
}
