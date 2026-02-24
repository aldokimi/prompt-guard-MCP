import nlp from "compromise";
import type { Detector } from "../detector.js";
import type { DetectionResult, EntityType, Span } from "../../types.js";

interface NerMapping {
  tag: string;
  entityType: EntityType;
  confidence: number;
}

const NER_MAPPINGS: NerMapping[] = [
  { tag: "Person", entityType: "PERSON", confidence: 0.8 },
  { tag: "Organization", entityType: "ORGANIZATION", confidence: 0.75 },
  { tag: "Place", entityType: "LOCATION", confidence: 0.7 },
];

/**
 * Common acronyms, tech terms, and generic words that compromise
 * misidentifies as organizations. All comparisons are case-insensitive.
 */
const SUPPRESS_ORG = new Set([
  // Cloud / infra
  "aws", "gcp", "azure", "ec2", "s3", "ecs", "eks", "rds", "iam", "vpc",
  "cdn", "alb", "elb", "nlb", "acm", "kms", "ssm", "sns", "sqs", "ecr",
  // Protocols & web
  "api", "http", "https", "ftp", "sftp", "ssh", "tcp", "udp", "dns",
  "ssl", "tls", "smtp", "imap", "pop3", "grpc", "graphql", "rest",
  "url", "uri", "ip", "ipv4", "ipv6", "ws", "wss",
  // Dev tools & formats
  "sdk", "cli", "ide", "ci", "cd", "npm", "pip", "git", "svn",
  "json", "yaml", "xml", "csv", "html", "css", "sql", "jwt", "oauth",
  "ssr", "csr", "spa", "pwa", "dom", "cors",
  // Languages & runtimes
  "js", "ts", "py", "rb", "go", "php",
  "jvm", "clr", "llvm", "wasm",
  // Titles / roles (not orgs)
  "ceo", "cto", "cfo", "coo", "cio", "vp", "hr", "qa", "pm", "em",
  // General tech
  "os", "cpu", "gpu", "ram", "ssd", "hdd", "vm", "ai", "ml", "llm",
  "nlp", "ner", "ocr", "rpa", "iot", "vpn", "mfa", "sso", "ldap",
  "rbac", "abac", "dlp", "siem", "waf", "ids", "ips",
  "db", "dbms", "orm", "etl", "elt", "olap", "oltp",
  "ui", "ux", "mvp", "poc", "saas", "paas", "iaas",
  "pdf", "png", "jpg", "gif", "svg", "zip", "tar",
  "eof", "eol", "nda", "sla", "gdpr", "hipaa", "pci",
  "mac", "uuid", "sha", "md5", "aes", "rsa",
]);

/**
 * Returns true if the matched text looks like a generic acronym/abbreviation
 * that should NOT be tagged as an ORGANIZATION.
 */
function isSuppressedOrg(matched: string): boolean {
  const lower = matched.toLowerCase();
  if (SUPPRESS_ORG.has(lower)) return true;

  // All-uppercase single words of 2-4 characters are almost always acronyms
  if (/^[A-Z]{2,4}$/.test(matched)) return true;

  return false;
}

export class CompromiseDetector implements Detector {
  readonly name = "ner";

  detect(text: string): DetectionResult {
    const doc = nlp(text);
    const spans: Span[] = [];
    const usedOffsets = new Set<number>();

    for (const mapping of NER_MAPPINGS) {
      const matches = doc.match(`#${mapping.tag}+`);

      matches.forEach((m) => {
        const matched = (m as any).text() as string;
        if (!matched || matched.length < 2) return;

        if (matched.split(/\s+/).length === 1 && matched[0] === matched[0].toLowerCase()) {
          return;
        }

        if (mapping.entityType === "ORGANIZATION" && isSuppressedOrg(matched)) {
          return;
        }

        let searchFrom = 0;
        let offset = text.indexOf(matched, searchFrom);
        while (offset !== -1 && usedOffsets.has(offset)) {
          searchFrom = offset + 1;
          offset = text.indexOf(matched, searchFrom);
        }
        if (offset === -1) return;

        usedOffsets.add(offset);

        spans.push({
          start: offset,
          end: offset + matched.length,
          entityType: mapping.entityType,
          text: matched,
          source: this.name,
          confidence: mapping.confidence,
        });
      });
    }

    return { spans };
  }
}
