# API Reference

PromptGuard exposes two interfaces: an HTTP REST API (when running in `--mode http`) and MCP tools (when running in default stdio mode).

## Table of Contents

- [HTTP REST API](#http-rest-api)
  - [Session Management](#session-management)
  - [POST /api/sanitize](#post-apisanitize)
  - [POST /api/unsanitize](#post-apiunsanitize)
  - [POST /api/scan](#post-apiscan)
  - [GET /api/history](#get-apihistory)
  - [DELETE /api/history](#delete-apihistory)
  - [DELETE /api/history/:id](#delete-apihistoryid)
  - [GET /api/health](#get-apihealth)
- [MCP Tools](#mcp-tools)
  - [sanitize](#sanitize)
  - [scan](#scan)
  - [unsanitize](#unsanitize)
- [Entity Types](#entity-types)

---

## HTTP REST API

Base URL: `http://localhost:3420` (configurable via `--port`)

All endpoints accept and return JSON. CORS is enabled with credentials support.

### Session Management

The HTTP server uses cookie-based sessions to isolate data between users. On first request to a session-scoped endpoint, the server sets an `HttpOnly` cookie (`pg_session`). All subsequent requests from the same browser use the same session.

Session-scoped resources (private per user):
- Vault mappings (placeholder-to-original data)
- Operation history

Session-free endpoints (stateless):
- `POST /api/scan`
- `GET /api/health`

Sessions expire after 4 hours of inactivity.

### POST /api/sanitize

Detects and redacts sensitive data from text. Stores the mapping in the session's encrypted vault.

**Request:**

```json
{
  "text": "Contact John Smith at john@acme.com or call 555-123-4567"
}
```

**Response (200):**

```json
{
  "sanitized": "Contact [PERSON_1] at [EMAIL_1] or call [PHONE_1]\n\n---\nNote: The placeholders [PERSON_1], [EMAIL_1], [PHONE_1] are anonymized references. Please keep them exactly as-is in your response...",
  "mappingId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "detectionsCount": 3,
  "detections": [
    {
      "type": "PERSON",
      "placeholder": "[PERSON_1]",
      "confidence": 0.8
    },
    {
      "type": "EMAIL",
      "placeholder": "[EMAIL_1]",
      "confidence": 0.95
    },
    {
      "type": "PHONE",
      "placeholder": "[PHONE_1]",
      "confidence": 0.9
    }
  ]
}
```

The `mappingId` is needed later to unsanitize the AI's response.

When no sensitive data is found:

```json
{
  "sanitized": "This is a normal sentence.",
  "detectionsCount": 0,
  "message": "No sensitive data detected."
}
```

**Error (400):**

```json
{
  "error": "Missing required field: text"
}
```

### POST /api/unsanitize

Replaces placeholders in the AI's response with original values from the session's vault.

**Request:**

```json
{
  "text": "Hello [PERSON_1], I've sent the document to [EMAIL_1].",
  "mappingId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
```

**Response (200):**

```json
{
  "restored": "Hello John Smith, I've sent the document to john@acme.com.",
  "replacementsCount": 2,
  "replacements": [
    {
      "placeholder": "[PERSON_1]",
      "original": "John Smith",
      "entityType": "PERSON"
    },
    {
      "placeholder": "[EMAIL_1]",
      "original": "john@acme.com",
      "entityType": "EMAIL"
    }
  ]
}
```

**Error (404):**

```json
{
  "error": "Mapping not found or expired. The vault entry may have been evicted."
}
```

### POST /api/scan

Scans text for sensitive data without redacting it. Use this to preview what would be detected. This endpoint is stateless and does not require a session.

**Request:**

```json
{
  "text": "Server 10.0.0.1 has key AKIAIOSFODNN7EXAMPLE"
}
```

**Response (200):**

```json
{
  "totalDetections": 2,
  "summary": {
    "IP_ADDRESS": 1,
    "API_KEY": 1
  },
  "detections": [
    {
      "type": "IP_ADDRESS",
      "text": "10.0.0.1",
      "position": { "start": 7, "end": 15 },
      "confidence": 0.9,
      "source": "ipAddress"
    },
    {
      "type": "API_KEY",
      "text": "AKIAIOSFODNN7EXAMPLE",
      "position": { "start": 24, "end": 44 },
      "confidence": 0.98,
      "source": "apiKey"
    }
  ]
}
```

### GET /api/history

Retrieves the session's operation history. Returns entries in reverse chronological order.

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `action` | string | no | Filter by `"sanitize"` or `"unsanitize"` |

**Response (200):**

```json
{
  "total": 2,
  "entries": [
    {
      "id": 2,
      "action": "unsanitize",
      "timestamp": "2025-01-15T10:31:00.000Z",
      "input": "Hello [PERSON_1]...",
      "output": "Hello John Smith...",
      "mappingId": "a1b2c3d4-...",
      "detectionsCount": 1,
      "detections": [
        { "type": "PERSON", "placeholder": "[PERSON_1]" }
      ],
      "vault": [
        {
          "placeholder": "[PERSON_1]",
          "entityType": "PERSON",
          "original": "John Smith"
        }
      ]
    },
    {
      "id": 1,
      "action": "sanitize",
      "timestamp": "2025-01-15T10:30:00.000Z",
      "input": "Contact John Smith at john@acme.com",
      "output": "Contact [PERSON_1] at [EMAIL_1]...",
      "mappingId": "a1b2c3d4-...",
      "detectionsCount": 2,
      "detections": [
        { "type": "PERSON", "placeholder": "[PERSON_1]" },
        { "type": "EMAIL", "placeholder": "[EMAIL_1]" }
      ],
      "vault": [
        {
          "placeholder": "[PERSON_1]",
          "entityType": "PERSON",
          "original": "John Smith"
        },
        {
          "placeholder": "[EMAIL_1]",
          "entityType": "EMAIL",
          "original": "john@acme.com"
        }
      ]
    }
  ]
}
```

### DELETE /api/history

Clears all history entries for the current session.

**Response (200):**

```json
{
  "message": "History cleared."
}
```

### DELETE /api/history/:id

Deletes a single history entry by ID.

**Response (200):**

```json
{
  "message": "Entry deleted.",
  "id": 1
}
```

**Error (404):**

```json
{
  "error": "History entry not found."
}
```

### GET /api/health

Health check endpoint. Stateless -- does not require a session.

**Response (200):**

```json
{
  "status": "ok",
  "version": "0.2.0",
  "activeSessions": 3
}
```

---

## MCP Tools

Available when running in default stdio mode (no `--mode` flag). These tools are registered on the MCP server and callable by any MCP client.

> Note: In MCP mode, a single Mapper instance is shared (there is no session isolation since MCP typically serves a single user per process).

### sanitize

Detects and redacts sensitive data from text, replacing matches with typed placeholders.

**Input Schema:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `text` | string | yes | The text to sanitize |

**Output:** Same JSON structure as the HTTP `/api/sanitize` endpoint, wrapped in an MCP text content block.

### scan

Scans text for sensitive data without redacting. Shows detected entities with positions and confidence scores.

**Input Schema:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `text` | string | yes | The text to scan |

**Output:** Same JSON structure as the HTTP `/api/scan` endpoint, wrapped in an MCP text content block.

### unsanitize

Replaces placeholders in the AI's response with original values from the vault.

**Input Schema:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `text` | string | yes | The AI's response text containing placeholders |
| `mappingId` | string | yes | The mapping ID returned by a previous `sanitize` call |

**Output:** Same JSON structure as the HTTP `/api/unsanitize` endpoint, wrapped in an MCP text content block.

---

## Entity Types

These are the possible values for the `type` field in detection results:

| Type | Description | Detection Source |
|------|-------------|-----------------|
| `EMAIL` | Email addresses | Rule-based (regex) |
| `PHONE` | Phone numbers (US formats) | Rule-based (regex + digit count) |
| `SSN` | US Social Security Numbers | Rule-based (regex + SSN validation) |
| `CREDIT_CARD` | Credit/debit card numbers | Rule-based (regex + Luhn algorithm) |
| `API_KEY` | API keys, tokens, secrets | Rule-based (regex + entropy analysis) |
| `PASSWORD` | Passwords and passphrases | Context-based credential detection |
| `CREDENTIAL` | Connection strings, private keys, JWTs, hex secrets | Context-based credential detection |
| `IP_ADDRESS` | IPv4 and IPv6 addresses | Rule-based (regex + range detection) |
| `URL` | Non-public URLs | Rule-based (regex + public domain filter) |
| `PERSON` | Person names | NLP (compromise library) |
| `ORGANIZATION` | Organization names | NLP (compromise library, with acronym suppression) |
| `LOCATION` | Place names, addresses | NLP (compromise library) |
| `CUSTOM` | User-defined patterns | Custom regex rules from config |

### Confidence Scores

Each detection includes a confidence score between 0 and 1:

| Range | Meaning |
|-------|---------|
| 0.90 - 1.00 | High confidence (structured patterns like AWS keys, emails) |
| 0.70 - 0.89 | Medium confidence (NER results, generic patterns) |
| 0.50 - 0.69 | Lower confidence (public IPs, generic secret patterns with entropy check) |
