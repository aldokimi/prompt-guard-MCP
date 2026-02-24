import type { Detector } from "../detector.js";
import type { DetectionResult, EntityType, Span } from "../../types.js";

interface CredentialPattern {
  name: string;
  regex: RegExp;
  entityType: EntityType;
  confidence: number;
  captureGroup?: number;
}

const CREDENTIAL_PATTERNS: CredentialPattern[] = [
  // Context-based: keyword near a quoted value
  // Matches: key: "VALUE", secret = 'VALUE', token: VALUE, etc.
  {
    name: "Contextual Secret (quoted)",
    regex: /\b(?:key|secret|token|credential|auth[_-]?token|api[_-]?key|api[_-]?secret|access[_-]?key|private[_-]?key|secret[_-]?key|signing[_-]?key|encryption[_-]?key|master[_-]?key|client[_-]?secret|app[_-]?secret)\b[\s]*(?:[:=]|is)\s*["']([^"'\s]{3,})["']/gi,
    entityType: "CREDENTIAL",
    confidence: 0.92,
    captureGroup: 0,
  },
  // Context-based: keyword near an unquoted value (e.g. "my key: ABCDEF123")
  {
    name: "Contextual Secret (unquoted)",
    regex: /\b(?:key|secret|token|credential|auth[_-]?token|api[_-]?key|api[_-]?secret|access[_-]?key|private[_-]?key|secret[_-]?key|signing[_-]?key|encryption[_-]?key|master[_-]?key|client[_-]?secret|app[_-]?secret)\b[\s]*(?:[:=]|is)\s+([A-Za-z0-9_\-/.+=]{6,})\b/gi,
    entityType: "CREDENTIAL",
    confidence: 0.80,
    captureGroup: 0,
  },

  // Password patterns
  {
    name: "Password (quoted)",
    regex: /\b(?:password|passwd|pwd|pass|passphrase|passcode|pin[_-]?code)\b[\s]*(?:[:=]|is)\s*["']([^"']{1,})["']/gi,
    entityType: "PASSWORD",
    confidence: 0.95,
    captureGroup: 0,
  },
  {
    name: "Password (unquoted)",
    regex: /\b(?:password|passwd|pwd|passphrase|passcode)\b[\s]*(?:[:=]|is)\s+([^"'\s]{3,})\b/gi,
    entityType: "PASSWORD",
    confidence: 0.85,
    captureGroup: 0,
  },

  // Database connection strings: protocol://user:password@host
  {
    name: "Connection String",
    regex: /\b(?:mongodb|postgres(?:ql)?|mysql|redis|amqp|mssql|mariadb):\/\/[^\s"']+/gi,
    entityType: "CREDENTIAL",
    confidence: 0.95,
  },

  // PEM private key blocks
  {
    name: "Private Key Block",
    regex: /-----BEGIN\s(?:RSA\s|EC\s|DSA\s|OPENSSH\s)?PRIVATE\sKEY-----[\s\S]*?-----END\s(?:RSA\s|EC\s|DSA\s|OPENSSH\s)?PRIVATE\sKEY-----/g,
    entityType: "CREDENTIAL",
    confidence: 0.99,
  },

  // JWT tokens: three base64url segments separated by dots
  {
    name: "JWT Token",
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_\-+/=]{10,}\b/g,
    entityType: "CREDENTIAL",
    confidence: 0.93,
  },

  // Hex-encoded secrets (32+ chars, often used for encryption keys, HMAC secrets)
  {
    name: "Hex Secret",
    regex: /\b(?:key|secret|token|hmac|hash|salt|nonce)\b[\s]*(?:[:=]|is)\s*["']?([0-9a-f]{32,})["']?\b/gi,
    entityType: "CREDENTIAL",
    confidence: 0.88,
    captureGroup: 0,
  },
];

export class CredentialDetector implements Detector {
  readonly name = "credential";

  detect(text: string): DetectionResult {
    const spans: Span[] = [];

    for (const pattern of CREDENTIAL_PATTERNS) {
      const regex = new RegExp(pattern.regex.source, pattern.regex.flags);
      for (const match of text.matchAll(regex)) {
        const raw = match[0];
        const start = match.index!;

        spans.push({
          start,
          end: start + raw.length,
          entityType: pattern.entityType,
          text: raw,
          source: this.name,
          confidence: pattern.confidence,
        });
      }
    }

    return { spans };
  }
}
