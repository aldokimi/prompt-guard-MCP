import { getAdapterForSite } from "./sites/registry.js";
import { getSettings } from "../shared/storage.js";
import { createSanitizeButton, setButtonLoading, showBadge, showToast } from "./button.js";
import type { SiteAdapter } from "./sites/adapter.js";
import type { SanitizeResponse, ErrorResponse } from "../shared/types.js";

let currentAdapter: SiteAdapter | null = null;
let injected = false;

async function handleSanitize() {
  if (!currentAdapter) return;

  const text = currentAdapter.getText().trim();
  if (!text) {
    showToast("Nothing to sanitize — input is empty.", true);
    return;
  }

  setButtonLoading(true);
  showBadge(0);

  try {
    const response: SanitizeResponse | ErrorResponse = await chrome.runtime.sendMessage({
      action: "sanitize",
      text,
    });

    if (!response.ok) {
      showToast(`Error: ${response.error}`, true);
      return;
    }

    if (response.detectionsCount === 0) {
      showToast("No sensitive data detected.");
      return;
    }

    currentAdapter.setText(response.sanitized);
    showBadge(response.detectionsCount);

    const types = response.detections.map((d) => d.type).filter(Boolean);
    const unique = [...new Set(types)];
    showToast(`Sanitized ${response.detectionsCount} item(s): ${unique.join(", ")}`);
  } catch (err: any) {
    const msg = err?.message ?? "Unknown error";
    if (msg.includes("Could not establish connection") || msg.includes("Receiving end does not exist")) {
      showToast("PromptGuard server not reachable. Is it running?", true);
    } else {
      showToast(`Error: ${msg}`, true);
    }
  } finally {
    setButtonLoading(false);
  }
}

function injectButton() {
  if (!currentAdapter || injected) return;

  const anchor = currentAdapter.getButtonAnchor();
  if (!anchor) return;

  if (document.getElementById("pg-sanitize-btn")) {
    injected = true;
    return;
  }

  const btn = createSanitizeButton(handleSanitize);
  anchor.insertBefore(btn, anchor.firstChild);
  injected = true;
}

function tryInject() {
  if (!currentAdapter) return;
  if (injected && document.getElementById("pg-sanitize-btn")) return;

  // Reset if button was removed (SPA navigation)
  if (injected && !document.getElementById("pg-sanitize-btn")) {
    injected = false;
  }

  const container = currentAdapter.findInputContainer();
  if (container) {
    injectButton();
  }
}

async function init() {
  const match = getAdapterForSite(location.hostname);
  if (!match) return;

  const settings = await getSettings();
  if (!settings.enabledSites[match.settingsKey]) return;

  currentAdapter = match.adapter;

  // Try immediately
  tryInject();

  // Watch for SPA navigations and dynamic DOM changes
  const observer = new MutationObserver(() => tryInject());
  observer.observe(document.body, { childList: true, subtree: true });
}

init();
