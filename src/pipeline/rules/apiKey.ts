import type { Detector } from "../detector.js";
import type { DetectionResult, Span } from "../../types.js";

interface KeyPattern {
  name: string;
  regex: RegExp;
  confidence: number;
}

const KEY_PATTERNS: KeyPattern[] = [
  { name: "AWS Access Key", regex: /\bAKIA[0-9A-Z]{16}\b/g, confidence: 0.98 },
  { name: "AWS Secret Key", regex: /\b[A-Za-z0-9/+=]{40}\b/g, confidence: 0.6 },
  { name: "GitHub Token", regex: /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{36,255}\b/g, confidence: 0.98 },
  { name: "GitLab Token", regex: /\bglpat-[A-Za-z0-9\-_]{20,}\b/g, confidence: 0.98 },
  { name: "Stripe Key", regex: /\b[sr]k_(live|test)_[A-Za-z0-9]{24,}\b/g, confidence: 0.98 },
  { name: "Slack Token", regex: /\bxox[bporas]-[A-Za-z0-9-]+\b/g, confidence: 0.95 },
  { name: "Generic Secret", regex: /\b(?:api[_-]?key|api[_-]?secret|access[_-]?token|secret[_-]?key|private[_-]?key)\s*[:=]\s*["']?([A-Za-z0-9_\-/.+=]{16,})["']?/gi, confidence: 0.85 },
  { name: "Bearer Token", regex: /\bBearer\s+[A-Za-z0-9_\-/.+=]{20,}\b/g, confidence: 0.9 },
];

function shannonEntropy(s: string): number {
  const freq = new Map<string, number>();
  for (const c of s) {
    freq.set(c, (freq.get(c) ?? 0) + 1);
  }
  let entropy = 0;
  for (const count of freq.values()) {
    const p = count / s.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

export class ApiKeyDetector implements Detector {
  readonly name = "apiKey";

  detect(text: string): DetectionResult {
    const spans: Span[] = [];

    for (const pattern of KEY_PATTERNS) {
      const regex = new RegExp(pattern.regex.source, pattern.regex.flags);
      for (const match of text.matchAll(regex)) {
        const raw = match[0];

        // For generic patterns, require high entropy to reduce false positives
        if (pattern.name === "AWS Secret Key" || pattern.name === "Generic Secret") {
          const target = match[1] ?? raw;
          if (shannonEntropy(target) < 3.5) continue;
        }

        spans.push({
          start: match.index!,
          end: match.index! + raw.length,
          entityType: "API_KEY",
          text: raw,
          source: this.name,
          confidence: pattern.confidence,
        });
      }
    }

    return { spans };
  }
}
