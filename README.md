# PromptGuard

Sanitize sensitive data from prompts before they reach external AI tools. PromptGuard detects and redacts PII, credentials, and internal data -- replacing them with typed placeholders like `[EMAIL_1]`, `[PERSON_2]`, `[API_KEY_1]` -- so your team can use ChatGPT, Gemini, Claude, or any AI assistant without leaking confidential information.

**Before:**
```
Contact John Smith at john.smith@acme-corp.com or call 555-123-4567.
Our AWS key is AKIAIOSFODNN7EXAMPLE.
```

**After:**
```
Contact [PERSON_1] at [EMAIL_1] or call [PHONE_1].
Our AWS key is [API_KEY_1].
```

## Ways to Use PromptGuard

| Method | Best for | How it works |
|--------|----------|--------------|
| **[Browser Extension](docs/user-guide.md#browser-extension)** | ChatGPT, Gemini, Claude users | Adds a shield button directly in the AI tool's input box. One click sanitizes in-place. |
| **[Web UI](docs/user-guide.md#web-ui)** | Any AI tool | Paste your prompt, click Sanitize, copy the clean text. Runs at `http://localhost:3420`. |
| **[REST API](docs/api-reference.md)** | Programmatic / custom integrations | `POST /api/sanitize` from any language or tool. |
| **[MCP Server](docs/user-guide.md#mcp-server)** | Cursor, Claude Desktop | Runs as a stdio MCP server with `sanitize` and `scan` tools. |

## Quick Start

```bash
# Clone and build
git clone https://github.com/your-org/prompt-guard-MCP.git
cd prompt-guard-MCP
npm install && npm run build

# Option A: Start the HTTP server (for Web UI, API, and browser extension)
npm run start:http

# Option B: Run with Docker
docker build -t prompt-guard .
docker run -p 3420:3420 prompt-guard

# Option C: Use as MCP server (for Cursor / Claude Desktop)
node dist/index.js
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

## Documentation

- **[User Guide](docs/user-guide.md)** -- Installation, server setup (local + Docker), browser extension, MCP integration, and configuration
- **[API Reference](docs/api-reference.md)** -- HTTP endpoints and MCP tool specifications
- **[Developer Guide](docs/developer-guide.md)** -- Architecture, development setup, contributing, testing, and adding custom detectors

## License

Apache-2.0
