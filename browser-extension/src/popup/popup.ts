import { getSettings, saveSettings } from "../shared/storage.js";
import type { ExtensionSettings } from "../shared/types.js";

const serverUrlInput = document.getElementById("serverUrl") as HTMLInputElement;
const saveBtn = document.getElementById("saveBtn") as HTMLButtonElement;
const statusDot = document.getElementById("statusDot") as HTMLElement;
const statusText = document.getElementById("statusText") as HTMLElement;

const siteCheckboxes: Record<string, HTMLInputElement> = {
  chatgpt: document.getElementById("site-chatgpt") as HTMLInputElement,
  gemini: document.getElementById("site-gemini") as HTMLInputElement,
  claude: document.getElementById("site-claude") as HTMLInputElement,
  generic: document.getElementById("site-generic") as HTMLInputElement,
};

async function loadSettings() {
  const settings = await getSettings();
  serverUrlInput.value = settings.serverUrl;

  for (const [key, checkbox] of Object.entries(siteCheckboxes)) {
    checkbox.checked = settings.enabledSites[key] ?? false;
  }

  checkHealth(settings.serverUrl);
}

async function checkHealth(serverUrl: string) {
  statusText.textContent = "Checking...";
  statusDot.className = "dot";

  try {
    const response = await chrome.runtime.sendMessage({ action: "health" });
    if (response.ok && response.status === "connected") {
      statusDot.className = "dot connected";
      statusText.textContent = "Connected to server";
    } else {
      statusDot.className = "dot disconnected";
      statusText.textContent = "Server not reachable";
    }
  } catch {
    statusDot.className = "dot disconnected";
    statusText.textContent = "Server not reachable";
  }
}

saveBtn.addEventListener("click", async () => {
  const enabledSites: Record<string, boolean> = {};
  for (const [key, checkbox] of Object.entries(siteCheckboxes)) {
    enabledSites[key] = checkbox.checked;
  }

  const settings: ExtensionSettings = {
    serverUrl: serverUrlInput.value.replace(/\/+$/, ""),
    enabledSites,
  };

  await saveSettings(settings);

  saveBtn.textContent = "Saved!";
  setTimeout(() => { saveBtn.textContent = "Save"; }, 1500);

  checkHealth(settings.serverUrl);
});

loadSettings();
