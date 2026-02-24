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
  header .badge {
    font-size: 0.7rem;
    padding: 0.15rem 0.5rem;
    background: #1f6feb33;
    color: #58a6ff;
    border-radius: 999px;
    font-weight: 500;
  }

  .subtitle {
    font-size: 0.85rem;
    color: #8b949e;
    padding: 0 2rem;
    margin-top: 0.5rem;
  }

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
</style>
</head>
<body>

<header>
  <h1>PromptGuard</h1>
  <span class="badge">v0.1.0</span>
</header>
<p class="subtitle">Sanitize sensitive data before sending prompts to ChatGPT, Gemini, Claude, or any AI tool.</p>

<main>
  <div class="panel">
    <div class="panel-header">
      <h2>Input</h2>
      <button class="btn-secondary" onclick="clearInput()">Clear</button>
    </div>
    <textarea id="input" placeholder="Paste your prompt here..."></textarea>
  </div>
  <div class="panel">
    <div class="panel-header">
      <h2>Sanitized Output</h2>
      <button class="btn-secondary" onclick="copyOutput()">Copy</button>
    </div>
    <textarea id="output" readonly placeholder="Sanitized text will appear here..."></textarea>
  </div>
</main>

<div class="actions">
  <button class="btn-primary" id="sanitizeBtn" onclick="sanitize()">Sanitize</button>
  <button class="btn-secondary" onclick="scan()">Scan Only</button>
  <span class="status" id="status"></span>
</div>

<div class="detections" id="detections"></div>

<div class="toast" id="toast">Copied to clipboard</div>

<script>
const input = document.getElementById("input");
const output = document.getElementById("output");
const status = document.getElementById("status");
const detections = document.getElementById("detections");
const toast = document.getElementById("toast");
const sanitizeBtn = document.getElementById("sanitizeBtn");

async function sanitize() {
  const text = input.value.trim();
  if (!text) return;

  status.textContent = "Sanitizing...";
  status.className = "status scanning";
  sanitizeBtn.disabled = true;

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

    renderDetections(data.detections || []);
  } catch (err) {
    status.textContent = "Error: " + err.message;
    status.className = "status";
  } finally {
    sanitizeBtn.disabled = false;
  }
}

async function scan() {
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

    renderDetections(data.detections || []);
  } catch (err) {
    status.textContent = "Error: " + err.message;
    status.className = "status";
  }
}

function renderDetections(items) {
  if (!items.length) {
    detections.innerHTML = "";
    return;
  }
  const html = '<div class="detection-bar">' +
    items.map(d => {
      const t = (d.type || "").toLowerCase();
      const label = d.placeholder || d.type;
      return '<span class="tag tag-' + t + '">' + escapeHtml(label) + '</span>';
    }).join("") +
    "</div>";
  detections.innerHTML = html;
}

function escapeHtml(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

function copyOutput() {
  const text = output.value;
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => {
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2000);
  });
}

function clearInput() {
  input.value = "";
  output.value = "";
  status.textContent = "";
  detections.innerHTML = "";
}

input.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") sanitize();
});
</script>

</body>
</html>`;

export function serveWebUI(res: import("node:http").ServerResponse) {
  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-cache",
  });
  res.end(HTML);
}
