export interface Span {
  start: number;
  end: number;
  entityType: EntityType;
  text: string;
  source: string;
  confidence: number;
}

export type EntityType =
  | "EMAIL"
  | "PHONE"
  | "SSN"
  | "CREDIT_CARD"
  | "API_KEY"
  | "PASSWORD"
  | "CREDENTIAL"
  | "IP_ADDRESS"
  | "URL"
  | "PERSON"
  | "ORGANIZATION"
  | "LOCATION"
  | "CUSTOM";

export interface DetectionResult {
  spans: Span[];
}

export interface SanitizeResult {
  sanitized: string;
  mappingId: string;
  detections: Span[];
}

export interface ScanResult {
  detections: Span[];
  summary: Record<EntityType, number>;
}

export interface CustomRule {
  name: string;
  pattern: string;
  flags?: string;
  entityType: EntityType;
}

export interface PromptGuardConfig {
  enabledDetectors: string[];
  customRules: CustomRule[];
  allowlist: string[];
  organizationProfileLogo?: string;
}
