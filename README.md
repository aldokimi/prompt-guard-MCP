# PromptGuard MCP

An MCP (Model Context Protocol) server that sanitizes sensitive data from prompts before they reach external AI tools. Employees can safely use their favorite AI assistants without leaking PII, credentials, or internal data.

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

## Usage with Cursor

Add to your Cursor MCP settings (`.cursor/mcp.json`):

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

## Usage with Claude Desktop

Add to your Claude Desktop config (`claude_desktop_config.json`):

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
# Run in development mode
npm run dev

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
src/
  index.ts                    # MCP server entry point
  types.ts                    # Shared type definitions
  tools/
    sanitize.ts               # sanitize tool handler
    scan.ts                   # scan tool handler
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
    mapper.ts                 # Stores placeholder-to-original mappings
  config/
    schema.ts                 # Zod config validation
    loader.ts                 # YAML/JSON config loader
```

## License

MIT
