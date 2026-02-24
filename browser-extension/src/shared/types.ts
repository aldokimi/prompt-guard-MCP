export interface SanitizeRequest {
  action: "sanitize";
  text: string;
}

export interface ScanRequest {
  action: "scan";
  text: string;
}

export interface HealthRequest {
  action: "health";
}

export type MessageRequest = SanitizeRequest | ScanRequest | HealthRequest;

export interface Detection {
  type: string;
  placeholder?: string;
  confidence?: number;
  text?: string;
}

export interface SanitizeResponse {
  ok: true;
  sanitized: string;
  mappingId?: string;
  detectionsCount: number;
  detections: Detection[];
}

export interface ErrorResponse {
  ok: false;
  error: string;
}

export type MessageResponse = SanitizeResponse | ErrorResponse | { ok: true; status: string };

export interface ExtensionSettings {
  serverUrl: string;
  enabledSites: Record<string, boolean>;
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  serverUrl: "http://localhost:3420",
  enabledSites: {
    chatgpt: true,
    gemini: true,
    claude: true,
    generic: false,
  },
};
