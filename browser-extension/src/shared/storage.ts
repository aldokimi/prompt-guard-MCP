import { DEFAULT_SETTINGS, type ExtensionSettings } from "./types.js";

export async function getSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.sync.get("settings");
  if (result.settings) {
    return { ...DEFAULT_SETTINGS, ...result.settings };
  }
  return { ...DEFAULT_SETTINGS };
}

export async function saveSettings(settings: ExtensionSettings): Promise<void> {
  await chrome.storage.sync.set({ settings });
}
