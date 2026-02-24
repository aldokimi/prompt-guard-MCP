# PromptGuard MCP

An MCP server and HTTP API that sanitizes sensitive data from prompts before they reach external AI tools. Employees can safely use ChatGPT, Gemini, Claude, or any AI assistant without leaking PII, credentials, or internal data.

## What It Does

PromptGuard sits between your team and external AI tools. It detects and redacts sensitive information, replacing it with typed placeholders like `[EMAIL_1]`, `[PERSON_2]`, `[API_KEY_1]`.

**Before sanitization:**
```
Contact John Smith at john.smith@acme-corp.com or call 555-123-4567.
Our AWS key is AKIAIOSFODNN7EXAMPLE. Deploy to https://internal.acme.net/api
```

**After sanitization:**
```
Contact [PERSON_1] at [EMAIL_1] or call [PHONE_1].
Our AWS key is [API_KEY_1]. Deploy to [URL_1]
```

## Two Ways to Use

### 1. MCP Mode (for MCP-compatible tools)

Runs as a stdio MCP server for tools like **Cursor** and **Claude Desktop**.

```bash
# Default mode
node dist/index.js
```

### 2. HTTP Mode (for ChatGPT, Gemini, and any AI tool)

Runs a REST API server with a built-in web UI. Employees open the web page, paste their prompt, click Sanitize, then copy the safe version into any AI tool.

```bash
# Start HTTP server on port 3420
node dist/index.js --mode http

# Or use a custom port
node dist/index.js --mode http --port 8080
```

Then open `http://localhost:3420` in your browser.

#### REST API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/sanitize` | Sanitize text, returns redacted version with placeholders |
| `POST` | `/api/scan` | Scan for sensitive data without redacting (preview mode) |
| `GET` | `/api/health` | Health check |
| `GET` | `/` | Web UI for paste-sanitize-copy workflow |

**Example:**

```bash
curl -X POST http://localhost:3420/api/sanitize \
  -H "Content-Type: application/json" \
  -d '{"text": "Email john@acme.com for the API key AKIAIOSFODNN7EXAMPLE"}'
```

The HTTP API supports CORS, so it can be called from browser extensions, internal portals, or any frontend.

## Detected Entity Types

| Category | Entities | Method |
|----------|----------|--------|
| **PII** | Email addresses, phone numbers, SSNs | Regex with validation |
| **Financial** | Credit card numbers (Luhn-validated) | Regex + Luhn check |
| **Credentials** | AWS keys, GitHub/GitLab tokens, Stripe keys, Slack tokens, Bearer tokens, generic API keys | Regex + entropy analysis |
| **Infrastructure** | IPv4/IPv6 addresses, internal URLs | Regex + private range detection |
| **Names** | Person names, organizations, locations | NLP (compromise) |
| **Custom** | Any pattern you define | Configurable regex |

## Installation

```bash
npm install
npm run build
```

## Integration

### Cursor

Add to `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "prompt-guard": {
      "command": "node",
      "args": ["/absolute/path/to/prompt-guard-MCP/dist/index.js"]
    }
  }
}
```

### Claude Desktop

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "prompt-guard": {
      "command": "node",
      "args": ["/absolute/path/to/prompt-guard-MCP/dist/index.js"]
    }
  }
}
```

### ChatGPT / Gemini / Claude (Browser Extension)

The browser extension adds a shield button directly into the AI tool's input box. One click sanitizes your prompt in-place before sending.

```bash
# 1. Start the PromptGuard HTTP server
npm run start:http

# 2. Build the extension
cd browser-extension
npm install && npm run build

# 3. Load in Chrome:
#    - Go to chrome://extensions
#    - Enable "Developer mode"
#    - Click "Load unpacked" → select the browser-extension/dist/ folder

# 4. Load in Firefox:
#    - Go to about:debugging#/runtime/this-firefox
#    - Click "Load Temporary Add-on" → select browser-extension/dist/manifest.json
```

Click the PromptGuard extension icon to configure the server URL and enable/disable per-site.

### Any AI Tool (Web UI / REST API)

For tools without a browser extension adapter, use the web UI or REST API:

```bash
npm run start:http
# Open http://localhost:3420
```

Workflow: paste your prompt in the web UI, click **Sanitize**, then copy the clean version into any AI tool.

For programmatic integrations, call the API directly:

```bash
curl -X POST http://localhost:3420/api/sanitize \
  -H "Content-Type: application/json" \
  -d '{"text": "your prompt"}'
```

## MCP Tools

### `sanitize`

Detects and redacts sensitive data, returning the sanitized text with placeholders.

**Input:** `{ "text": "your prompt here" }`

**Output:**
```json
{
  "sanitized": "Contact [PERSON_1] at [EMAIL_1]",
  "mappingId": "uuid-for-future-rehydration",
  "detectionsCount": 2,
  "detections": [
    { "type": "PERSON", "placeholder": "[PERSON_1]" },
    { "type": "EMAIL", "placeholder": "[EMAIL_1]" }
  ]
}
```

### `scan`

Preview mode -- scans for sensitive data without redacting. Shows what would be detected, with positions and confidence scores.

**Input:** `{ "text": "your prompt here" }`

**Output:**
```json
{
  "totalDetections": 2,
  "summary": { "EMAIL": 1, "PHONE": 1 },
  "detections": [
    {
      "type": "EMAIL",
      "text": "john@acme.com",
      "position": { "start": 10, "end": 23 },
      "confidence": 0.95,
      "source": "email"
    }
  ]
}
```

## Configuration

Create a `prompt-guard.yaml` file in your project root, `.config/`, or `~/.config/prompt-guard/`:

```yaml
# Which detectors to enable (all enabled by default)
enabledDetectors:
  - email
  - phone
  - ssn
  - creditCard
  - apiKey
  - ipAddress
  - url
  - ner

# Custom regex rules for company-specific patterns
customRules:
  - name: "Internal Project Code"
    pattern: "PRJ-\\d{4,6}"
    entityType: CUSTOM
  - name: "Employee ID"
    pattern: "EMP[A-Z]\\d{6}"
    entityType: CUSTOM

# Values to never redact (case-insensitive)
allowlist:
  - "John Doe"
  - "Acme Corp"
```

## Development

```bash
# MCP mode (stdio, for Cursor/Claude Desktop)
npm run dev

# HTTP mode (REST API + web UI, for ChatGPT/Gemini/any tool)
npm run dev:http

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Type check
npx tsc --noEmit

# Build
npm run build
```

## Architecture

```
browser-extension/                # Chrome + Firefox extension (Manifest V3)
  manifest.json
  src/
    content/                      # Content script injected into AI sites
      index.ts                    # MutationObserver + button injection
      button.ts                   # Shield button + badge + toast UI
      sites/
        adapter.ts                # SiteAdapter interface
        chatgpt.ts, gemini.ts, claude.ts, generic.ts
        registry.ts               # Hostname -> adapter mapping
    background/
      service-worker.ts           # Proxies API calls from content script
    popup/
      popup.html, popup.ts        # Settings UI (server URL, site toggles)
    shared/
      api.ts, storage.ts, types.ts

src/
  index.ts                    # Entry point (--mode stdio | http)
  types.ts                    # Shared type definitions
  tools/
    sanitize.ts               # MCP sanitize tool handler
    scan.ts                   # MCP scan tool handler
  http/
    server.ts                 # HTTP server with REST API endpoints
    ui.ts                     # Built-in web UI (single-page app)
  pipeline/
    detector.ts               # Detector interface
    aggregator.ts             # Span merging and allowlist filtering
    pipeline.ts               # Orchestrates all detectors
    rules/                    # Rule-based detectors (regex)
      email.ts, phone.ts, ssn.ts, creditCard.ts,
      apiKey.ts, ipAddress.ts, url.ts, custom.ts
    ner/
      compromise.ts           # NLP-based entity detection
  redactor/
    redactor.ts               # Replaces spans with placeholders
    mapper.ts                 # Stores placeholder-to-original mappings (TTL-evicted)
  config/
    schema.ts                 # Zod config validation
    loader.ts                 # YAML/JSON config loader
```

## License

Apache-2.0
