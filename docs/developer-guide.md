# Developer Guide

This guide covers the architecture, development workflow, and how to contribute to PromptGuard.

## Table of Contents

- [Architecture](#architecture)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [How the Detection Pipeline Works](#how-the-detection-pipeline-works)
- [Adding a New Detector](#adding-a-new-detector)
- [Adding a New Site Adapter](#adding-a-new-site-adapter)
- [Testing](#testing)
- [Building](#building)
- [Contributing](#contributing)

---

## Architecture

PromptGuard has four main layers:

```
                    ┌──────────────────────────┐
                    │    Browser Extension      │
                    │  (Content Script + Popup)  │
                    └───────────┬──────────────┘
                                │ POST /api/sanitize
                    ┌───────────▼──────────────┐
                    │    HTTP Server / MCP      │
                    │    (src/index.ts)          │
                    └───────────┬──────────────┘
                                │
        ┌───────────────────────▼───────────────────────┐
        │              Core Engine                       │
        │                                                │
        │  ┌─────────┐  ┌─────────┐  ┌────────────┐    │
        │  │  Rules   │  │  Cred   │  │    NER     │    │
        │  │ Detectors│  │Detector │  │  Detector  │    │
        │  └────┬─────┘  └────┬────┘  └─────┬──────┘    │
        │       └──────┬──────┴─────────────┘            │
        │         Aggregator                              │
        │              │                                  │
        │         Redactor ──▶ Mapper ──▶ Vault           │
        │              │                   (AES-256-GCM)  │
        │         Unsanitizer                             │
        └───────────────────────────────────────────────┘
                                │
        ┌───────────────────────▼───────────────────────┐
        │            Session Layer (HTTP only)            │
        │                                                │
        │  SessionManager ──▶ per-user History + Mapper  │
        │  (cookie-based, TTL eviction)                  │
        └────────────────────────────────────────────────┘
```

1. **Server layer** (`src/index.ts`): Entry point supporting two modes -- `stdio` (MCP) and `http` (REST API + Web UI). In HTTP mode, each user gets an isolated session with its own Mapper and History. In MCP mode, a single Mapper is shared (single-user by nature).

2. **Detection pipeline** (`src/pipeline/`): A chain of detectors that each scan input text and return annotated spans. The aggregator merges overlapping spans, and the redactor replaces them with placeholders.

3. **Vault and Mapper** (`src/vault/`, `src/redactor/mapper.ts`): The Mapper stores placeholder-to-original mappings. All original values are encrypted at rest using AES-256-GCM via the Vault. Decryption happens only during unsanitize operations.

4. **Session Manager** (`src/http/session.ts`): In HTTP mode, assigns each browser a private session via an HttpOnly cookie. Each session holds its own Mapper (vault) and History. Sessions expire after 4 hours of inactivity and are capped at 500 concurrent sessions.

5. **Browser extension** (`browser-extension/`): A Manifest V3 extension that injects a sanitize button into AI tools and communicates with the HTTP server via a service worker.

---

## Development Setup

**Prerequisites:** Node.js 18+, npm

```bash
# Server
npm install
npm run dev:http          # HTTP mode with hot reload (tsx)
npm run dev               # MCP stdio mode

# Browser extension
cd browser-extension
npm install
npm run build             # Build to dist/
npm run watch             # Rebuild on changes
```

---

## Project Structure

```
src/
  index.ts                      # Entry point (--mode stdio | http)
  types.ts                      # Shared type definitions
  tools/
    sanitize.ts                 # MCP sanitize tool
    scan.ts                     # MCP scan tool
    unsanitize.ts               # MCP unsanitize tool
  http/
    server.ts                   # HTTP server + REST API
    ui.ts                       # Embedded Web UI (single HTML page)
    session.ts                  # Session manager (cookie-based isolation)
  pipeline/
    detector.ts                 # Detector interface
    aggregator.ts               # Span merging + allowlist filtering
    pipeline.ts                 # Orchestrates detectors
    rules/
      email.ts                  # Email detector
      phone.ts                  # Phone number detector
      ssn.ts                    # SSN detector
      creditCard.ts             # Credit card detector (Luhn)
      apiKey.ts                 # API key / secret detector (entropy)
      credential.ts             # Credential detector (passwords, JWTs, connection strings)
      ipAddress.ts              # IP address detector
      url.ts                    # Internal URL detector
      custom.ts                 # Custom regex rules from config
    ner/
      compromise.ts             # NLP entity detector (names, orgs, places)
  redactor/
    redactor.ts                 # Replaces spans with placeholders + appends AI instruction
    mapper.ts                   # Stores placeholder-to-original mappings (encrypted via Vault)
    unsanitize.ts               # Replaces placeholders with originals for AI response restoration
  vault/
    vault.ts                    # AES-256-GCM encryption/decryption for sensitive data at rest
  history/
    history.ts                  # Operation history store (sanitize/unsanitize records + vault snapshots)
  config/
    schema.ts                   # Zod config validation
    loader.ts                   # YAML/JSON config loader

browser-extension/
  manifest.json                 # Manifest V3
  src/
    content/                    # Injected into AI tool pages
      index.ts                  # MutationObserver + orchestration
      button.ts                 # Shield button UI
      sites/
        adapter.ts              # SiteAdapter interface
        chatgpt.ts              # ChatGPT adapter
        gemini.ts               # Gemini adapter
        claude.ts               # Claude adapter
        generic.ts              # Generic textarea fallback
        registry.ts             # Hostname -> adapter mapping
    background/
      service-worker.ts         # API proxy for content script
    popup/
      popup.html/ts/css         # Extension settings UI
    shared/
      api.ts                    # HTTP client for PromptGuard API
      storage.ts                # chrome.storage wrapper
      types.ts                  # Message types
```

---

## How the Detection Pipeline Works

1. **Input** arrives as a plain string (from MCP tool or HTTP endpoint).

2. **Detectors** run in parallel. Each detector implements the `Detector` interface:

   ```typescript
   interface Detector {
     readonly name: string;
     detect(text: string): DetectionResult;
   }
   ```

   Each returns an array of `Span` objects: `{ start, end, entityType, text, source, confidence }`.

3. **Allowlist filtering** removes spans whose text matches any allowlisted value (case-insensitive).

4. **Aggregation** sorts spans by position and merges overlapping ones. When two spans overlap, the merged result keeps the widest boundaries and the metadata from the highest-confidence detection.

5. **Redaction** replaces each span with a typed placeholder (`[EMAIL_1]`, `[PERSON_2]`, etc.) and stores the mapping in the session's Mapper. An instruction is appended to the output telling the AI to preserve placeholders.

6. **Vault encryption** -- the Mapper encrypts original values using AES-256-GCM before storing them. Decryption only occurs during unsanitize.

7. **Unsanitize** -- when the AI responds, the user submits the response text with the `mappingId`. The Unsanitizer decrypts the vault, replaces each placeholder with its original value, and returns the restored text.

### NLP Detection (NER)

The NER detector (`src/pipeline/ner/compromise.ts`) uses [compromise](https://github.com/spencermountain/compromise), a lightweight NLP library that runs entirely in-process -- no external API calls, no data leaves the machine.

**How it works:**

1. The input text is parsed into a compromise document, which tokenizes and applies part-of-speech tagging using a built-in English lexicon and grammar rules.

2. Three entity types are queried using compromise's match syntax:

   | Tag | Entity Type | Confidence | Examples |
   |-----|-------------|------------|----------|
   | `#Person+` | `PERSON` | 0.80 | "John Smith", "Dr. Ramirez" |
   | `#Organization+` | `ORGANIZATION` | 0.75 | "Goldman Sachs", "Microsoft" |
   | `#Place+` | `LOCATION` | 0.70 | "New York", "California" |

3. **False positive suppression** -- several filters prevent common misclassifications:
   - Single lowercase words are ignored (e.g., "john" alone won't trigger, but "John" will)
   - A ~150-term suppression list filters out tech acronyms and abbreviations that compromise frequently misidentifies as organizations (e.g., API, AWS, JWT, HTTP, DNS, CEO, SSN, etc.)
   - Any 2-4 character all-uppercase word is automatically suppressed for organizations, since these are almost always acronyms rather than company names

4. **Duplicate handling** -- a `usedOffsets` set tracks positions already assigned to spans, so when the same name appears multiple times in the text, each occurrence gets its own correctly positioned span.

**Trade-offs:**

- **Pros**: Fast, fully offline/private, zero network calls, no API keys needed, works well for common Western names and well-known organizations
- **Cons**: Less accurate than cloud-based NER models (GPT, Google NLP, spaCy transformers), limited language support (English-focused), may miss uncommon names or non-standard formatting

Confidence scores reflect this -- NER results are scored lower (0.7-0.8) than regex-based detectors (0.85-0.98) since NLP is inherently more heuristic.

---

## Adding a New Detector

To add a detector for a new entity type (e.g., IBAN numbers):

1. **Create the detector file** at `src/pipeline/rules/iban.ts`:

   ```typescript
   import type { Detector } from "../detector.js";
   import type { DetectionResult, Span } from "../../types.js";

   const IBAN_RE = /\b[A-Z]{2}\d{2}[A-Z0-9]{4}\d{7}([A-Z0-9]?){0,16}\b/g;

   export class IbanDetector implements Detector {
     readonly name = "iban";

     detect(text: string): DetectionResult {
       const spans: Span[] = [];
       for (const match of text.matchAll(IBAN_RE)) {
         spans.push({
           start: match.index!,
           end: match.index! + match[0].length,
           entityType: "CUSTOM", // or add "IBAN" to the EntityType union
           text: match[0],
           source: this.name,
           confidence: 0.9,
         });
       }
       return { spans };
     }
   }
   ```

2. **Register it** in `src/pipeline/pipeline.ts`:

   ```typescript
   import { IbanDetector } from "./rules/iban.js";

   // Add to DETECTOR_REGISTRY:
   iban: () => new IbanDetector(),
   ```

3. **Add it to the default config** in `src/config/schema.ts` (add `"iban"` to the default `enabledDetectors` array).

4. **Write tests** at `src/pipeline/rules/iban.test.ts`.

5. **Run tests**: `npm test`

---

## Adding a New Site Adapter

To support a new AI tool in the browser extension:

1. **Create the adapter** at `browser-extension/src/content/sites/newsite.ts`:

   ```typescript
   import type { SiteAdapter } from "./adapter.js";

   export class NewSiteAdapter implements SiteAdapter {
     readonly name = "newsite";

     findInputContainer(): HTMLElement | null {
       return document.querySelector(".chat-input-wrapper");
     }

     getText(): string {
       const el = document.querySelector("textarea.chat-input");
       return (el as HTMLTextAreaElement)?.value ?? "";
     }

     setText(text: string): void {
       const el = document.querySelector("textarea.chat-input") as HTMLTextAreaElement;
       if (!el) return;
       const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
       setter?.call(el, text);
       el.dispatchEvent(new Event("input", { bubbles: true }));
     }

     getButtonAnchor(): HTMLElement | null {
       return document.querySelector(".send-button")?.parentElement ?? null;
     }
   }
   ```

2. **Register it** in `browser-extension/src/content/sites/registry.ts`:

   ```typescript
   import { NewSiteAdapter } from "./newsite.js";

   // Add to the SITES array:
   {
     hostPatterns: ["newsite.ai"],
     settingsKey: "newsite",
     factory: () => new NewSiteAdapter(),
   },
   ```

3. **Add to manifest.json**: Add `"https://newsite.ai/*"` to `content_scripts.matches` and `host_permissions`.

4. **Add a toggle** in `browser-extension/src/popup/popup.html` and update `DEFAULT_SETTINGS` in `shared/types.ts`.

5. **Rebuild**: `npm run build`

---

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run a specific test file
npx vitest run src/pipeline/rules/email.test.ts

# Type-check without building
npx tsc --noEmit
```

The test suite covers:
- All rule-based detectors (positive matches, edge cases, validation)
- Credential detector (passwords, connection strings, JWTs, private keys, value-only redaction)
- NER detector (entity recognition, organization false positive suppression)
- Aggregator span merging and overlap resolution
- Redactor placeholder replacement and AI instruction appending
- Mapper CRUD, placeholder numbering, and vault encryption/decryption
- Vault AES-256-GCM encryption, unique IV generation, and tamper detection
- Unsanitize placeholder restoration
- History recording, filtering, deletion, vault snapshots, and max entry limits
- Pipeline integration (multi-entity detection, config filtering, custom rules)

---

## Building

```bash
# Server
npm run build                 # TypeScript -> dist/

# Browser extension
cd browser-extension
npm run build                 # TypeScript -> dist/ (loadable as unpacked extension)
npm run package               # Build + zip for distribution

# Docker
docker build -t prompt-guard .
```

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes
4. Add tests for any new functionality
5. Ensure all tests pass: `npm test`
6. Ensure TypeScript compiles cleanly: `npx tsc --noEmit`
7. Submit a pull request

### Guidelines

- Every detector must have corresponding tests
- Keep detectors stateless and side-effect-free
- Use confidence scores honestly (high for precise patterns, lower for heuristic matches)
- Site adapters should be resilient to DOM changes (use multiple fallback selectors)
- Don't add dependencies without justification
- Session-scoped data must never leak between users
