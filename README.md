# PromptGuard

Sanitize sensitive data from prompts before they reach external AI tools. PromptGuard detects and redacts PII, credentials, and internal data -- replacing them with typed placeholders like `[EMAIL_1]`, `[PERSON_2]`, `[API_KEY_1]` -- so your team can use ChatGPT, Gemini, Claude, or any AI assistant without leaking confidential information.

When the AI responds, **unsanitize** the output to restore the original data from an encrypted vault -- all within your private session.

**Before:**
```
Contact John Smith at john.smith@acme-corp.com or call 555-123-4567.
Our AWS key is AKIAIOSFODNN7EXAMPLE.
The database password is "s3cretP@ss!".
```

**After:**
```
Contact [PERSON_1] at [EMAIL_1] or call [PHONE_1].
Our AWS key is [API_KEY_1].
The database password is [PASSWORD_1].
```

## Ways to Use PromptGuard

| Method | Best for | How it works |
|--------|----------|--------------|
| **[Browser Extension](docs/user-guide.md#browser-extension)** | ChatGPT, Gemini, Claude users | Adds a shield button directly in the AI tool's input box. One click sanitizes in-place. |
| **[Web UI](docs/user-guide.md#web-ui)** | Any AI tool | Paste your prompt, sanitize, copy clean text. Paste the AI response back and unsanitize to restore originals. |
| **[REST API](docs/api-reference.md)** | Programmatic / custom integrations | `POST /api/sanitize` and `POST /api/unsanitize` from any language or tool. |
| **[MCP Server](docs/user-guide.md#mcp-server)** | Cursor, Claude Desktop | Runs as a stdio MCP server with `sanitize`, `scan`, and `unsanitize` tools. |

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
| **Secrets** | Passwords, connection strings, private keys, JWTs, hex-encoded secrets | Context-based credential detection |
| **Infrastructure** | IPv4/IPv6 addresses, internal URLs | Regex + private range detection |
| **Names** | Person names, organizations, locations | NLP (compromise) |
| **Custom** | Any pattern you define | Configurable regex |

## Key Features

- **Encrypted Vault** -- Sensitive data is encrypted at rest using AES-256-GCM. Original values are only decrypted when restoring AI responses.
- **Unsanitize** -- Paste the AI's response and restore all placeholders to original values in one click.
- **Operation History** -- Review past sanitize/unsanitize operations with full vault snapshots.
- **Session Isolation** -- Each user gets a private session (cookie-based). Vault, history, and mappings are never shared between users.
- **Organization Branding** -- Display your company logo alongside PromptGuard in the Web UI via `organizationProfileLogo` config.

## Documentation

- **[User Guide](docs/user-guide.md)** -- Installation, server setup (local + Docker), browser extension, MCP integration, configuration, and session management
- **[API Reference](docs/api-reference.md)** -- HTTP endpoints, MCP tool specifications, entity types, and session handling
- **[Developer Guide](docs/developer-guide.md)** -- Architecture, development setup, contributing, testing, and adding custom detectors

## License

Apache-2.0
