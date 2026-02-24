import type { SiteAdapter } from "./adapter.js";
import { ChatGPTAdapter } from "./chatgpt.js";
import { GeminiAdapter } from "./gemini.js";
import { ClaudeAdapter } from "./claude.js";
import { GenericAdapter } from "./generic.js";

interface SiteEntry {
  hostPatterns: string[];
  settingsKey: string;
  factory: () => SiteAdapter;
}

const SITES: SiteEntry[] = [
  {
    hostPatterns: ["chatgpt.com", "chat.openai.com"],
    settingsKey: "chatgpt",
    factory: () => new ChatGPTAdapter(),
  },
  {
    hostPatterns: ["gemini.google.com"],
    settingsKey: "gemini",
    factory: () => new GeminiAdapter(),
  },
  {
    hostPatterns: ["claude.ai"],
    settingsKey: "claude",
    factory: () => new ClaudeAdapter(),
  },
];

export function getAdapterForSite(hostname: string): { adapter: SiteAdapter; settingsKey: string } | null {
  for (const site of SITES) {
    if (site.hostPatterns.some((p) => hostname.includes(p))) {
      return { adapter: site.factory(), settingsKey: site.settingsKey };
    }
  }

  // Generic fallback
  return { adapter: new GenericAdapter(), settingsKey: "generic" };
}
