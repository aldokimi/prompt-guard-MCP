# User Guide

This guide covers everything you need to install, configure, and use PromptGuard.

## Table of Contents

- [Server Setup](#server-setup)
  - [Local Installation](#local-installation)
  - [Docker](#docker)
- [Browser Extension](#browser-extension)
  - [Installing from a Release](#installing-from-a-release)
  - [Building from Source](#building-from-source)
  - [Chrome Installation](#chrome-installation)
  - [Firefox Installation](#firefox-installation)
  - [Extension Settings](#extension-settings)
- [Web UI](#web-ui)
  - [Sanitize Tab](#sanitize-tab)
  - [Unsanitize Tab](#unsanitize-tab)
  - [History Tab](#history-tab)
- [MCP Server](#mcp-server)
  - [Cursor](#cursor)
  - [Claude Desktop](#claude-desktop)
- [Sessions and Privacy](#sessions-and-privacy)
- [Configuration](#configuration)
  - [Config File Locations](#config-file-locations)
  - [Detectors](#detectors)
  - [Custom Rules](#custom-rules)
  - [Allowlist](#allowlist)
  - [Organization Branding](#organization-branding)

---

## Server Setup

The PromptGuard server powers the browser extension, web UI, and REST API. You need it running for everything except MCP mode.

### Local Installation

**Prerequisites:** Node.js 18+ and npm.

```bash
git clone https://github.com/your-org/prompt-guard-MCP.git
cd prompt-guard-MCP
npm install
npm run build
```

Start the HTTP server:

```bash
npm run start:http
```

The server runs at `http://localhost:3420` by default. Use `--port` to change it:

```bash
node dist/index.js --mode http --port 8080
```

### Docker

Build and run with Docker (no Node.js installation needed):

```bash
docker build -t prompt-guard .
docker run -p 3420:3420 prompt-guard
```

To use a custom port:

```bash
docker run -p 8080:8080 prompt-guard --port 8080
```

To mount a custom config file:

```bash
docker run -p 3420:3420 \
  -v /path/to/prompt-guard.yaml:/app/prompt-guard.yaml \
  prompt-guard
```

---

## Browser Extension

The browser extension adds a green shield button directly into the input box on ChatGPT, Gemini, and Claude. Clicking it sanitizes your prompt in-place before you send it.

### Installing from a Release

1. Download the latest `prompt-guard-extension-v*.zip` from the [Releases](https://github.com/your-org/prompt-guard-MCP/releases) page.
2. Follow the Chrome or Firefox instructions below.

### Building from Source

```bash
cd browser-extension
npm install
npm run package
```

This produces a `prompt-guard-extension-v0.1.0.zip` file.

### Chrome Installation

1. Go to `chrome://extensions`
2. Enable **Developer mode** (toggle in the top-right)
3. Either:
   - Click **Load unpacked** and select the `browser-extension/dist/` folder, or
   - Drag and drop the `.zip` file onto the page

### Firefox Installation

1. Go to `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on**
3. Select `manifest.json` from the extracted zip or the `browser-extension/dist/` folder

> Note: Firefox temporary add-ons are removed when the browser closes. For persistent installation, the extension needs to be signed by Mozilla or installed as an unlisted add-on.

### Extension Settings

Click the PromptGuard icon in your browser toolbar to open settings:

- **Server URL**: The address of your PromptGuard HTTP server (default: `http://localhost:3420`)
- **Enabled Sites**: Toggle sanitization on/off for ChatGPT, Gemini, Claude, and generic sites
- **Connection Status**: Green dot = connected, red dot = server not reachable

### Supported Sites

| Site | Status | Notes |
|------|--------|-------|
| ChatGPT (chatgpt.com) | Supported | Handles both textarea and contenteditable inputs |
| Gemini (gemini.google.com) | Supported | Works with rich-textarea web component |
| Claude (claude.ai) | Supported | Handles ProseMirror-based editor |
| Other sites | Generic fallback | Works on any site with a standard textarea (enable "Other sites" in settings) |

---

## Web UI

The built-in web UI provides a three-tab workflow: **Sanitize**, **Unsanitize**, and **History**.

Start the server and open `http://localhost:3420` in your browser.

### Sanitize Tab

1. Paste your prompt in the **Original Prompt** panel
2. Click **Sanitize** (or press `Ctrl+Enter`)
3. Copy the sanitized text from the **Sanitized Output** panel
4. Paste into ChatGPT, Gemini, or any AI tool

The sanitized output includes an instruction appended at the end telling the AI to preserve placeholders, so you can unsanitize the response later.

**Scan Only** mode shows detected entities without redacting them.

### Unsanitize Tab

After receiving a response from the AI:

1. Switch to the **Unsanitize** tab
2. Select the vault entry (mapping) that corresponds to the original sanitized prompt from the dropdown
3. Paste the AI's response into the input field
4. Click **Unsanitize**
5. The placeholders (`[PERSON_1]`, `[EMAIL_1]`, etc.) are replaced with the original values

Vault entries persist across page refreshes as long as the session is active.

### History Tab

The history tab shows a chronological log of all sanitize and unsanitize operations:

- Filter by **All**, **Sanitize**, or **Unsanitize** actions
- Each entry shows the original input, output, detected entity types, and a truncated vault ID
- Click **Show Vault** on any entry to reveal the full placeholder-to-original mapping table
- Delete individual entries or clear all history

---

## MCP Server

PromptGuard runs as a stdio MCP server for tools that support the Model Context Protocol. Three tools are available: `sanitize`, `scan`, and `unsanitize`.

### Cursor

Add to your project's `.cursor/mcp.json`:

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

---

## Sessions and Privacy

When running in HTTP mode, PromptGuard assigns each browser a **private session** via an HttpOnly cookie (`pg_session`). This ensures:

- Your vault mappings (placeholder-to-original data) are only accessible to your session
- Your history entries are isolated from other users
- Other users on the same server cannot see or access your sensitive data

Sessions expire after **4 hours** of inactivity. The server is capped at 500 concurrent sessions.

The header displays a green dot with "Private session" to confirm isolation is active.

---

## Configuration

PromptGuard is configured via a YAML or JSON file. All settings are optional -- sensible defaults are used when no config file is found.

### Config File Locations

PromptGuard searches for config files in this order:

1. `./prompt-guard.yaml` (project root)
2. `./.config/prompt-guard.yaml`
3. `~/.config/prompt-guard/prompt-guard.yaml`

Supported filenames: `prompt-guard.yaml`, `prompt-guard.yml`, `prompt-guard.json`

### Detectors

Control which detectors are active:

```yaml
enabledDetectors:
  - email
  - phone
  - ssn
  - creditCard
  - apiKey
  - credential     # Passwords, connection strings, JWTs, private keys (context-based)
  - ipAddress
  - url
  - ner            # NLP-based: person names, organizations, locations
```

The `ner` detector uses the [compromise](https://github.com/spencermountain/compromise) NLP library to identify person names, organizations, and locations. It runs entirely locally -- no data is sent to external services. It includes built-in suppression for ~150 common tech acronyms (e.g., API, AWS, JWT) to avoid false positives. See the [Developer Guide](developer-guide.md#nlp-detection-ner) for technical details.

Remove entries to disable specific detectors. For example, to only detect credentials and PII:

```yaml
enabledDetectors:
  - email
  - phone
  - ssn
  - creditCard
  - apiKey
  - credential
```

### Custom Rules

Define regex patterns for company-specific data:

```yaml
customRules:
  - name: "Internal Project Code"
    pattern: "PRJ-\\d{4,6}"
    entityType: CUSTOM

  - name: "Employee ID"
    pattern: "EMP[A-Z]\\d{6}"
    entityType: CUSTOM

  - name: "Internal Hostname"
    pattern: "[a-z]+-[a-z]+\\.internal\\.corp\\.net"
    flags: "gi"
    entityType: URL
```

Each rule requires:
- `name`: A descriptive label
- `pattern`: A JavaScript-compatible regex pattern
- `entityType`: One of `EMAIL`, `PHONE`, `SSN`, `CREDIT_CARD`, `API_KEY`, `PASSWORD`, `CREDENTIAL`, `IP_ADDRESS`, `URL`, `PERSON`, `ORGANIZATION`, `LOCATION`, or `CUSTOM`

Optional:
- `flags`: Regex flags (default: `"g"`)

### Allowlist

Values that should never be redacted, even if detected:

```yaml
allowlist:
  - "John Doe"        # A test name used in examples
  - "Acme Corp"       # Your company's public name
  - "127.0.0.1"       # Localhost
```

Matching is case-insensitive.

### Organization Branding

Display your organization's logo alongside the PromptGuard title in the Web UI header:

```yaml
organizationProfileLogo: "/path/to/your/company-logo.png"
```

Supported formats: PNG, SVG, JPG, GIF, WebP. The path can be absolute or relative to the working directory. When set, the logo appears to the left of "PromptGuard", separated by a subtle vertical divider.
