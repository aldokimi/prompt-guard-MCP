import type { ServerResponse } from "node:http";

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>PromptGuard</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: #0f1117;
    color: #e1e4e8;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  header {
    padding: 1.5rem 2rem;
    border-bottom: 1px solid #21262d;
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  header h1 { font-size: 1.4rem; font-weight: 600; }

  .org-logo {
    height: 32px;
    width: auto;
    object-fit: contain;
    border-radius: 4px;
  }

  .logo-divider {
    width: 1px;
    height: 24px;
    background: #30363d;
  }

  header .badge {
    font-size: 0.7rem;
    padding: 0.15rem 0.5rem;
    background: #1f6feb33;
    color: #58a6ff;
    border-radius: 999px;
    font-weight: 500;
  }

  .session-info {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.72rem;
    color: #8b949e;
  }

  .session-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #3fb950;
    display: inline-block;
  }

  .subtitle {
    font-size: 0.85rem;
    color: #8b949e;
    padding: 0 2rem;
    margin-top: 0.5rem;
  }

  .tabs {
    display: flex;
    gap: 0;
    padding: 1rem 2rem 0;
    max-width: 1400px;
    width: 100%;
    margin: 0 auto;
  }

  .tab-btn {
    padding: 0.6rem 1.5rem;
    border: 1px solid #30363d;
    border-bottom: none;
    border-radius: 8px 8px 0 0;
    background: #161b22;
    color: #8b949e;
    font-size: 0.85rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s;
  }

  .tab-btn:hover { color: #c9d1d9; }

  .tab-btn.active {
    background: #0f1117;
    color: #58a6ff;
    border-color: #58a6ff;
    border-bottom: 1px solid #0f1117;
    position: relative;
    z-index: 1;
  }

  .tab-content {
    display: none;
    flex: 1;
    flex-direction: column;
  }

  .tab-content.active { display: flex; }

  main {
    flex: 1;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
    padding: 1.5rem 2rem;
    max-width: 1400px;
    width: 100%;
    margin: 0 auto;
  }

  @media (max-width: 768px) {
    main { grid-template-columns: 1fr; }
  }

  .panel {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .panel-header h2 {
    font-size: 0.9rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #8b949e;
  }

  textarea {
    flex: 1;
    min-height: 300px;
    background: #161b22;
    border: 1px solid #30363d;
    border-radius: 8px;
    color: #e1e4e8;
    font-family: "SF Mono", "Fira Code", monospace;
    font-size: 0.85rem;
    line-height: 1.6;
    padding: 1rem;
    resize: vertical;
    outline: none;
    transition: border-color 0.15s;
  }

  textarea:focus { border-color: #58a6ff; }
  textarea[readonly] { cursor: default; }

  .actions {
    display: flex;
    gap: 0.75rem;
    padding: 0 2rem 1.5rem;
    max-width: 1400px;
    width: 100%;
    margin: 0 auto;
    flex-wrap: wrap;
    align-items: center;
  }

  button {
    padding: 0.6rem 1.25rem;
    border-radius: 6px;
    border: 1px solid #30363d;
    font-size: 0.85rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s;
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  .btn-primary {
    background: #238636;
    border-color: #2ea043;
    color: #fff;
  }

  .btn-primary:hover { background: #2ea043; }
  .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

  .btn-restore {
    background: #1f6feb;
    border-color: #388bfd;
    color: #fff;
  }

  .btn-restore:hover { background: #388bfd; }
  .btn-restore:disabled { opacity: 0.5; cursor: not-allowed; }

  .btn-secondary {
    background: #21262d;
    color: #c9d1d9;
  }

  .btn-secondary:hover { background: #30363d; }

  .detections {
    padding: 0 2rem 1.5rem;
    max-width: 1400px;
    width: 100%;
    margin: 0 auto;
  }

  .detection-bar {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
    align-items: center;
  }

  .tag {
    font-size: 0.75rem;
    padding: 0.2rem 0.6rem;
    border-radius: 999px;
    font-weight: 500;
    font-family: "SF Mono", "Fira Code", monospace;
  }

  .tag-email { background: #1f6feb33; color: #58a6ff; }
  .tag-phone { background: #8957e533; color: #bc8cff; }
  .tag-ssn { background: #f8514933; color: #ff7b72; }
  .tag-credit_card { background: #f8514933; color: #ff7b72; }
  .tag-api_key { background: #da363333; color: #f85149; }
  .tag-password { background: #da363333; color: #f85149; }
  .tag-credential { background: #da363333; color: #f85149; }
  .tag-ip_address { background: #d2992233; color: #e3b341; }
  .tag-url { background: #d2992233; color: #e3b341; }
  .tag-person { background: #3fb95033; color: #56d364; }
  .tag-organization { background: #3fb95033; color: #56d364; }
  .tag-location { background: #3fb95033; color: #56d364; }
  .tag-custom { background: #8b949e33; color: #8b949e; }

  .status {
    font-size: 0.8rem;
    color: #8b949e;
    padding: 0.3rem 0;
  }

  .status.success { color: #56d364; }
  .status.scanning { color: #e3b341; }

  .toast {
    position: fixed;
    bottom: 2rem;
    right: 2rem;
    background: #238636;
    color: #fff;
    padding: 0.75rem 1.25rem;
    border-radius: 8px;
    font-size: 0.85rem;
    opacity: 0;
    transform: translateY(10px);
    transition: all 0.2s;
    pointer-events: none;
  }

  .toast.show {
    opacity: 1;
    transform: translateY(0);
  }

  .vault-id {
    font-family: "SF Mono", "Fira Code", monospace;
    font-size: 0.75rem;
    color: #8b949e;
    background: #161b22;
    border: 1px solid #30363d;
    border-radius: 4px;
    padding: 0.2rem 0.5rem;
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    max-width: 280px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .vault-id .lock { color: #56d364; }

  .vault-banner {
    font-size: 0.8rem;
    color: #8b949e;
    padding: 0.5rem 0.75rem;
    background: #161b22;
    border: 1px solid #30363d;
    border-radius: 6px;
    margin-bottom: 0.5rem;
  }

  .vault-banner .lock { color: #56d364; margin-right: 0.3rem; }

  select {
    padding: 0.5rem 0.75rem;
    border-radius: 6px;
    border: 1px solid #30363d;
    background: #161b22;
    color: #e1e4e8;
    font-size: 0.85rem;
    outline: none;
    cursor: pointer;
    min-width: 200px;
  }

  select:focus { border-color: #58a6ff; }

  .flow-arrow {
    display: flex;
    align-items: center;
    justify-content: center;
    color: #8b949e;
    font-size: 1.2rem;
  }

  @media (max-width: 768px) {
    .flow-arrow { transform: rotate(90deg); }
  }

  .history-controls {
    display: flex;
    gap: 0.75rem;
    padding: 1rem 2rem;
    max-width: 1400px;
    width: 100%;
    margin: 0 auto;
    align-items: center;
    flex-wrap: wrap;
  }

  .filter-btn {
    padding: 0.4rem 1rem;
    border-radius: 999px;
    border: 1px solid #30363d;
    background: #161b22;
    color: #8b949e;
    font-size: 0.8rem;
    font-weight: 500;
    cursor: pointer;
  }

  .filter-btn.active {
    background: #1f6feb33;
    color: #58a6ff;
    border-color: #58a6ff;
  }

  .filter-btn:hover { color: #c9d1d9; }

  .btn-danger {
    background: #da3633;
    border-color: #f85149;
    color: #fff;
    margin-left: auto;
  }

  .btn-danger:hover { background: #f85149; }

  .history-list {
    padding: 0 2rem 2rem;
    max-width: 1400px;
    width: 100%;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .history-empty {
    text-align: center;
    color: #8b949e;
    padding: 3rem 0;
    font-size: 0.9rem;
  }

  .history-card {
    background: #161b22;
    border: 1px solid #30363d;
    border-radius: 8px;
    padding: 1rem 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    transition: border-color 0.15s;
  }

  .history-card:hover { border-color: #484f58; }

  .history-card-header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .history-action {
    font-size: 0.7rem;
    font-weight: 600;
    padding: 0.15rem 0.6rem;
    border-radius: 999px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .history-action.sanitize { background: #238636; color: #fff; }
  .history-action.unsanitize { background: #1f6feb; color: #fff; }

  .history-time {
    font-size: 0.75rem;
    color: #8b949e;
    font-family: "SF Mono", "Fira Code", monospace;
  }

  .history-vault {
    font-size: 0.7rem;
    color: #56d364;
    font-family: "SF Mono", "Fira Code", monospace;
    margin-left: auto;
  }

  .history-texts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }

  @media (max-width: 768px) {
    .history-texts { grid-template-columns: 1fr; }
  }

  .history-text-block {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .history-text-label {
    font-size: 0.7rem;
    text-transform: uppercase;
    color: #8b949e;
    letter-spacing: 0.05em;
    font-weight: 600;
  }

  .history-text-value {
    font-size: 0.8rem;
    color: #c9d1d9;
    font-family: "SF Mono", "Fira Code", monospace;
    background: #0d1117;
    border: 1px solid #21262d;
    border-radius: 4px;
    padding: 0.5rem;
    max-height: 120px;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-word;
    line-height: 1.5;
  }

  .vault-section {
    margin-top: 0.25rem;
  }

  .vault-toggle {
    font-size: 0.75rem;
    color: #58a6ff;
    background: none;
    border: none;
    cursor: pointer;
    padding: 0.2rem 0;
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
  }

  .vault-toggle:hover { text-decoration: underline; }

  .vault-table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 0.4rem;
    font-size: 0.75rem;
    font-family: "SF Mono", "Fira Code", monospace;
  }

  .vault-table th {
    text-align: left;
    padding: 0.3rem 0.5rem;
    color: #8b949e;
    border-bottom: 1px solid #21262d;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    font-size: 0.65rem;
  }

  .vault-table td {
    padding: 0.3rem 0.5rem;
    border-bottom: 1px solid #161b22;
    color: #c9d1d9;
  }

  .vault-table .original { color: #f85149; }

  .btn-delete-sm {
    font-size: 0.7rem;
    padding: 0.2rem 0.6rem;
    background: transparent;
    border: 1px solid #da3633;
    color: #f85149;
    border-radius: 4px;
    cursor: pointer;
  }

  .btn-delete-sm:hover { background: #da363333; }
</style>
</head>
<body>

<header>
  <!-- ORG_LOGO_SLOT -->
  <h1>PromptGuard</h1>
  <span class="badge">v0.2.0</span>
  <span class="session-info"><span class="session-dot"></span> Private session</span>
</header>
<p class="subtitle">Sanitize sensitive data before sending prompts to AI tools, then restore original data in the response.</p>

<div class="tabs">
  <button class="tab-btn active" onclick="switchTab('sanitize')">Sanitize</button>
  <button class="tab-btn" onclick="switchTab('unsanitize')">Unsanitize</button>
  <button class="tab-btn" onclick="switchTab('history')">History</button>
</div>

<!-- SANITIZE TAB -->
<div class="tab-content active" id="tab-sanitize">
  <main>
    <div class="panel">
      <div class="panel-header">
        <h2>Original Prompt</h2>
        <button class="btn-secondary" onclick="clearSanitize()">Clear</button>
      </div>
      <textarea id="input" placeholder="Paste your prompt here..."></textarea>
    </div>
    <div class="panel">
      <div class="panel-header">
        <h2>Sanitized Output</h2>
        <button class="btn-secondary" onclick="copyText('sanitize-output')">Copy</button>
      </div>
      <textarea id="sanitize-output" readonly placeholder="Sanitized text will appear here..."></textarea>
    </div>
  </main>

  <div class="actions">
    <button class="btn-primary" id="sanitizeBtn" onclick="sanitize()">Sanitize</button>
    <button class="btn-secondary" onclick="scan()">Scan Only</button>
    <span class="status" id="sanitize-status"></span>
    <span class="vault-id" id="vault-id" style="display:none">
      <span class="lock">&#128274;</span>
      <span id="vault-id-text"></span>
    </span>
  </div>

  <div class="detections" id="sanitize-detections"></div>
</div>

<!-- UNSANITIZE TAB -->
<div class="tab-content" id="tab-unsanitize">
  <main>
    <div class="panel">
      <div class="panel-header">
        <h2>AI Response (with placeholders)</h2>
        <button class="btn-secondary" onclick="clearUnsanitize()">Clear</button>
      </div>
      <div class="vault-banner">
        <span class="lock">&#128274;</span>
        Select the vault entry from your sanitize session, then paste the AI response below.
      </div>
      <select id="vault-select">
        <option value="">-- select a vault entry --</option>
      </select>
      <textarea id="unsanitize-input" placeholder="Paste the AI response containing placeholders like [PERSON_1], [EMAIL_1]..."></textarea>
    </div>
    <div class="panel">
      <div class="panel-header">
        <h2>Restored Output</h2>
        <button class="btn-secondary" onclick="copyText('unsanitize-output')">Copy</button>
      </div>
      <textarea id="unsanitize-output" readonly placeholder="Restored text with original data will appear here..."></textarea>
    </div>
  </main>

  <div class="actions">
    <button class="btn-restore" id="unsanitizeBtn" onclick="unsanitizeText()">Restore Original Data</button>
    <span class="status" id="unsanitize-status"></span>
  </div>

  <div class="detections" id="unsanitize-detections"></div>
</div>

<!-- HISTORY TAB -->
<div class="tab-content" id="tab-history">
  <div class="history-controls">
    <button class="filter-btn active" onclick="filterHistory('all')">All</button>
    <button class="filter-btn" onclick="filterHistory('sanitize')">Sanitize</button>
    <button class="filter-btn" onclick="filterHistory('unsanitize')">Unsanitize</button>
    <button class="btn-secondary" onclick="loadHistory()">Refresh</button>
    <button class="btn-danger" onclick="clearHistory()">Clear History</button>
  </div>
  <div class="history-list" id="history-list">
    <div class="history-empty">No history yet. Sanitize or unsanitize a prompt to get started.</div>
  </div>
</div>

<div class="toast" id="toast">Copied to clipboard</div>

<script>
const vaultEntries = [];

let currentFilter = "all";

function switchTab(tab) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
  document.getElementById("tab-" + tab).classList.add("active");
  const tabBtns = document.querySelectorAll(".tab-btn");
  for (const btn of tabBtns) {
    if (btn.getAttribute("onclick") === "switchTab('" + tab + "')") {
      btn.classList.add("active");
    }
  }
  if (tab === "history") loadHistory();
}

async function sanitize() {
  const input = document.getElementById("input");
  const output = document.getElementById("sanitize-output");
  const status = document.getElementById("sanitize-status");
  const btn = document.getElementById("sanitizeBtn");
  const text = input.value.trim();
  if (!text) return;

  status.textContent = "Sanitizing...";
  status.className = "status scanning";
  btn.disabled = true;

  try {
    const res = await fetch("/api/sanitize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();

    output.value = data.sanitized;
    status.textContent = data.detectionsCount === 0
      ? "No sensitive data detected."
      : data.detectionsCount + " item(s) redacted.";
    status.className = "status success";

    if (data.mappingId) {
      const vaultIdEl = document.getElementById("vault-id");
      const vaultIdText = document.getElementById("vault-id-text");
      vaultIdEl.style.display = "inline-flex";
      vaultIdText.textContent = data.mappingId;

      vaultEntries.push({
        id: data.mappingId,
        preview: text.substring(0, 50) + (text.length > 50 ? "..." : ""),
        count: data.detectionsCount,
        time: new Date().toLocaleTimeString(),
      });
      refreshVaultSelect();
    }

    renderDetections(data.detections || [], "sanitize-detections");
  } catch (err) {
    status.textContent = "Error: " + err.message;
    status.className = "status";
  } finally {
    btn.disabled = false;
  }
}

async function scan() {
  const input = document.getElementById("input");
  const status = document.getElementById("sanitize-status");
  const text = input.value.trim();
  if (!text) return;

  status.textContent = "Scanning...";
  status.className = "status scanning";

  try {
    const res = await fetch("/api/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();

    status.textContent = data.totalDetections === 0
      ? "No sensitive data found."
      : data.totalDetections + " item(s) detected (not redacted).";
    status.className = "status success";

    renderDetections(data.detections || [], "sanitize-detections");
  } catch (err) {
    status.textContent = "Error: " + err.message;
    status.className = "status";
  }
}

async function unsanitizeText() {
  const input = document.getElementById("unsanitize-input");
  const output = document.getElementById("unsanitize-output");
  const status = document.getElementById("unsanitize-status");
  const select = document.getElementById("vault-select");
  const btn = document.getElementById("unsanitizeBtn");

  const text = input.value.trim();
  const mappingId = select.value;

  if (!text) {
    status.textContent = "Please paste the AI response first.";
    status.className = "status";
    return;
  }
  if (!mappingId) {
    status.textContent = "Please select a vault entry.";
    status.className = "status";
    return;
  }

  status.textContent = "Restoring...";
  status.className = "status scanning";
  btn.disabled = true;

  try {
    const res = await fetch("/api/unsanitize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, mappingId }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Request failed");
    }

    const data = await res.json();

    output.value = data.restored;
    status.textContent = data.replacementsCount === 0
      ? "No placeholders found to replace."
      : data.replacementsCount + " placeholder(s) restored.";
    status.className = "status success";

    if (data.replacements && data.replacements.length > 0) {
      const items = data.replacements.map(r => ({
        type: r.entityType,
        placeholder: r.placeholder,
      }));
      renderDetections(items, "unsanitize-detections");
    }
  } catch (err) {
    status.textContent = "Error: " + err.message;
    status.className = "status";
  } finally {
    btn.disabled = false;
  }
}

function refreshVaultSelect() {
  const select = document.getElementById("vault-select");
  select.innerHTML = '<option value="">-- select a vault entry --</option>';
  for (const entry of vaultEntries) {
    const opt = document.createElement("option");
    opt.value = entry.id;
    opt.textContent = "[" + entry.time + "] " + entry.count + " items - " + entry.preview;
    select.appendChild(opt);
  }
  if (vaultEntries.length > 0) {
    select.value = vaultEntries[vaultEntries.length - 1].id;
  }
}

function renderDetections(items, containerId) {
  const container = document.getElementById(containerId);
  if (!items.length) {
    container.innerHTML = "";
    return;
  }
  const html = '<div class="detection-bar">' +
    items.map(d => {
      const t = (d.type || "").toLowerCase();
      const label = d.placeholder || d.type;
      return '<span class="tag tag-' + t + '">' + escapeHtml(label) + '</span>';
    }).join("") +
    "</div>";
  container.innerHTML = html;
}

function escapeHtml(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

function copyText(elemId) {
  const text = document.getElementById(elemId).value;
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => {
    const toast = document.getElementById("toast");
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2000);
  });
}

function clearSanitize() {
  document.getElementById("input").value = "";
  document.getElementById("sanitize-output").value = "";
  document.getElementById("sanitize-status").textContent = "";
  document.getElementById("sanitize-detections").innerHTML = "";
  document.getElementById("vault-id").style.display = "none";
}

function clearUnsanitize() {
  document.getElementById("unsanitize-input").value = "";
  document.getElementById("unsanitize-output").value = "";
  document.getElementById("unsanitize-status").textContent = "";
  document.getElementById("unsanitize-detections").innerHTML = "";
}

document.getElementById("input").addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") sanitize();
});

document.getElementById("unsanitize-input").addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") unsanitizeText();
});

async function loadVaultEntries() {
  try {
    const res = await fetch("/api/history?action=sanitize");
    const data = await res.json();
    const entries = data.entries || [];
    for (const e of entries.reverse()) {
      if (e.mappingId && e.detectionsCount > 0) {
        vaultEntries.push({
          id: e.mappingId,
          preview: e.input.substring(0, 50) + (e.input.length > 50 ? "..." : ""),
          count: e.detectionsCount,
          time: new Date(e.timestamp).toLocaleTimeString(),
        });
      }
    }
    if (vaultEntries.length > 0) refreshVaultSelect();
  } catch (err) {
    console.error("Failed to load vault entries:", err);
  }
}

loadVaultEntries();

async function loadHistory() {
  const url = currentFilter === "all" ? "/api/history" : "/api/history?action=" + currentFilter;
  try {
    const res = await fetch(url);
    const data = await res.json();
    renderHistory(data.entries || []);
  } catch (err) {
    console.error("Failed to load history:", err);
  }
}

async function clearHistory() {
  if (!confirm("Clear all history?")) return;
  try {
    await fetch("/api/history", { method: "DELETE" });
    renderHistory([]);
  } catch (err) {
    console.error("Failed to clear history:", err);
  }
}

function filterHistory(filter) {
  currentFilter = filter;
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  const filterBtns = document.querySelectorAll(".filter-btn");
  for (const btn of filterBtns) {
    if (btn.getAttribute("onclick") === "filterHistory('" + filter + "')") {
      btn.classList.add("active");
    }
  }
  loadHistory();
}

function renderHistory(entries) {
  const list = document.getElementById("history-list");
  if (!entries.length) {
    list.innerHTML = '<div class="history-empty">No history yet. Sanitize or unsanitize a prompt to get started.</div>';
    return;
  }

  list.innerHTML = entries.map(e => {
    const time = new Date(e.timestamp).toLocaleString();
    const inputPreview = truncate(e.input, 300);
    const outputPreview = truncate(e.output, 300);
    const tags = (e.detections || []).map(d => {
      const t = (d.type || "").toLowerCase();
      return '<span class="tag tag-' + t + '">' + escapeHtml(d.placeholder || d.type) + '</span>';
    }).join("");

    let vaultHtml = "";
    if (e.vault && e.vault.length > 0) {
      const vaultId = "vault-detail-" + e.id;
      const rows = e.vault.map(v =>
        '<tr><td>' + escapeHtml(v.placeholder) + '</td>'
        + '<td><span class="tag tag-' + v.entityType.toLowerCase() + '">' + escapeHtml(v.entityType) + '</span></td>'
        + '<td class="original">' + escapeHtml(v.original) + '</td></tr>'
      ).join("");
      vaultHtml = '<div class="vault-section">'
        + '<button class="vault-toggle" onclick="toggleVault(\\'' + vaultId + '\\')">&#128274; Show Vault (' + e.vault.length + ' entries)</button>'
        + '<div id="' + vaultId + '" style="display:none">'
        + '<table class="vault-table"><thead><tr><th>Placeholder</th><th>Type</th><th>Original Value</th></tr></thead><tbody>'
        + rows
        + '</tbody></table></div></div>';
    }

    return '<div class="history-card" id="history-card-' + e.id + '">'
      + '<div class="history-card-header">'
      + '<span class="history-action ' + e.action + '">' + e.action + '</span>'
      + '<span class="history-time">' + escapeHtml(time) + '</span>'
      + (e.detectionsCount > 0 ? '<span style="font-size:0.75rem;color:#8b949e">' + e.detectionsCount + ' detection(s)</span>' : '')
      + (e.mappingId ? '<span class="history-vault">&#128274; ' + escapeHtml(e.mappingId.substring(0, 8)) + '...</span>' : '')
      + '<button class="btn-delete-sm" onclick="deleteHistoryEntry(' + e.id + ')" style="margin-left:auto">Delete</button>'
      + '</div>'
      + '<div class="history-texts">'
      + '<div class="history-text-block"><span class="history-text-label">' + (e.action === "sanitize" ? "Original" : "AI Response") + '</span><div class="history-text-value">' + escapeHtml(inputPreview) + '</div></div>'
      + '<div class="history-text-block"><span class="history-text-label">' + (e.action === "sanitize" ? "Sanitized" : "Restored") + '</span><div class="history-text-value">' + escapeHtml(outputPreview) + '</div></div>'
      + '</div>'
      + (tags ? '<div class="detection-bar">' + tags + '</div>' : '')
      + vaultHtml
      + '</div>';
  }).join("");
}

function toggleVault(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const btn = el.previousElementSibling;
  if (el.style.display === "none") {
    el.style.display = "block";
    if (btn) btn.innerHTML = "&#128274; Hide Vault (" + el.querySelectorAll("tr").length + " entries)";
  } else {
    el.style.display = "none";
    if (btn) btn.innerHTML = "&#128274; Show Vault (" + el.querySelectorAll("tr").length + " entries)";
  }
}

async function deleteHistoryEntry(id) {
  try {
    const res = await fetch("/api/history/" + id, { method: "DELETE" });
    if (res.ok) {
      const card = document.getElementById("history-card-" + id);
      if (card) card.remove();
      const list = document.getElementById("history-list");
      if (list && !list.children.length) {
        list.innerHTML = '<div class="history-empty">No history yet. Sanitize or unsanitize a prompt to get started.</div>';
      }
    }
  } catch (err) {
    console.error("Failed to delete entry:", err);
  }
}

function truncate(str, len) {
  if (!str) return "";
  return str.length > len ? str.substring(0, len) + "..." : str;
}
</script>

</body>
</html>`;

export function serveWebUI(res: import("node:http").ServerResponse, hasOrgLogo = false) {
  const logoHtml = hasOrgLogo
    ? '<img src="/org-logo" alt="Organization Logo" class="org-logo" /><div class="logo-divider"></div>'
    : "";
  const rendered = HTML.replace("<!-- ORG_LOGO_SLOT -->", logoHtml);

  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-cache",
  });
  res.end(rendered);
}
