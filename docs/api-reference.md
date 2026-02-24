# API Reference

PromptGuard exposes two interfaces: an HTTP REST API (when running in `--mode http`) and MCP tools (when running in default stdio mode).

## Table of Contents

- [HTTP REST API](#http-rest-api)
  - [POST /api/sanitize](#post-apisanitize)
  - [POST /api/scan](#post-apiscan)
  - [GET /api/health](#get-apihealth)
- [MCP Tools](#mcp-tools)
  - [sanitize](#sanitize)
  - [scan](#scan)
- [Entity Types](#entity-types)

---

## HTTP REST API

Base URL: `http://localhost:3420` (configurable via `--port`)

All endpoints accept and return JSON. CORS is enabled for all origins.

### POST /api/sanitize

Detects and redacts sensitive data from text.

**Request:**

```json
{
  "text": "Contact John Smith at john@acme.com or call 555-123-4567"
}
```

**Response (200):**

```json
{
  "sanitized": "Contact [PERSON_1] at [EMAIL_1] or call [PHONE_1]",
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

### POST /api/scan

Scans text for sensitive data without redacting it. Use this to preview what would be detected.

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

### GET /api/health

Health check endpoint.

**Response (200):**

```json
{
  "status": "ok",
  "version": "0.1.0"
}
```

---

## MCP Tools

Available when running in default stdio mode (no `--mode` flag). These tools are registered on the MCP server and callable by any MCP client.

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
| `IP_ADDRESS` | IPv4 and IPv6 addresses | Rule-based (regex + range detection) |
| `URL` | Non-public URLs | Rule-based (regex + public domain filter) |
| `PERSON` | Person names | NLP (compromise library) |
| `ORGANIZATION` | Organization names | NLP (compromise library) |
| `LOCATION` | Place names, addresses | NLP (compromise library) |
| `CUSTOM` | User-defined patterns | Custom regex rules from config |

### Confidence Scores

Each detection includes a confidence score between 0 and 1:

| Range | Meaning |
|-------|---------|
| 0.90 - 1.00 | High confidence (structured patterns like AWS keys, emails) |
| 0.70 - 0.89 | Medium confidence (NER results, generic patterns) |
| 0.50 - 0.69 | Lower confidence (public IPs, generic secret patterns with entropy check) |
