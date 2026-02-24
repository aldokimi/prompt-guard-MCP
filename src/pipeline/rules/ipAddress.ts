import type { Detector } from "../detector.js";
import type { DetectionResult, Span } from "../../types.js";

// IPv4 addresses
const IPV4_RE = /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g;

// Simplified IPv6 (full and compressed forms)
const IPV6_RE = /\b(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}\b|(?:[0-9a-fA-F]{1,4}:){1,7}:|(?:[0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}/g;

function isPrivateOrInternal(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4) return false;

  // 10.x.x.x
  if (parts[0] === 10) return true;
  // 172.16.x.x - 172.31.x.x
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  // 192.168.x.x
  if (parts[0] === 192 && parts[1] === 168) return true;

  return false;
}

export class IpAddressDetector implements Detector {
  readonly name = "ipAddress";

  detect(text: string): DetectionResult {
    const spans: Span[] = [];

    for (const match of text.matchAll(IPV4_RE)) {
      const raw = match[0];
      spans.push({
        start: match.index!,
        end: match.index! + raw.length,
        entityType: "IP_ADDRESS",
        text: raw,
        source: this.name,
        confidence: isPrivateOrInternal(raw) ? 0.9 : 0.7,
      });
    }

    for (const match of text.matchAll(IPV6_RE)) {
      const raw = match[0];
      spans.push({
        start: match.index!,
        end: match.index! + raw.length,
        entityType: "IP_ADDRESS",
        text: raw,
        source: this.name,
        confidence: 0.8,
      });
    }

    return { spans };
  }
}
