import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { resolve, extname } from "node:path";
import type { Pipeline } from "../pipeline/pipeline.js";
import type { Mapper } from "../redactor/mapper.js";
import { redact } from "../redactor/redactor.js";
import { unsanitize } from "../redactor/unsanitize.js";
import { History } from "../history/history.js";
import type { EntityType, PromptGuardConfig } from "../types.js";
import { serveWebUI } from "./ui.js";

const MIME_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

function parseBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
    req.on("error", reject);
  });
}

function json(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(JSON.stringify(data, null, 2));
}

function cors(res: ServerResponse) {
  res.writeHead(204, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end();
}

export function startHttpServer(pipeline: Pipeline, mapper: Mapper, port: number, config?: PromptGuardConfig) {
  const history = new History();

  const logoPath = config?.organizationProfileLogo
    ? resolve(process.cwd(), config.organizationProfileLogo)
    : null;
  const hasLogo = logoPath !== null && existsSync(logoPath);

  const server = createServer(async (req, res) => {
    try {
      if (req.method === "OPTIONS") {
        cors(res);
        return;
      }

      const url = new URL(req.url ?? "/", `http://localhost:${port}`);

      if (url.pathname === "/api/sanitize" && req.method === "POST") {
        const body = JSON.parse(await parseBody(req));
        const text = body.text;
        if (typeof text !== "string") {
          json(res, 400, { error: "Missing required field: text" });
          return;
        }

        const spans = pipeline.detect(text);

        if (spans.length === 0) {
          history.record("sanitize", text, text, []);
          json(res, 200, {
            sanitized: text,
            detectionsCount: 0,
            message: "No sensitive data detected.",
          });
          return;
        }

        const mapping = mapper.createMapping(spans);
        const sanitized = redact(text, spans, mapping);

        const detections = spans.map((s, i) => ({
          type: s.entityType,
          placeholder: mapping.entries[i]?.placeholder ?? "",
          confidence: s.confidence,
        }));

        history.record(
          "sanitize",
          text,
          sanitized,
          detections.map((d) => ({ type: d.type, placeholder: d.placeholder })),
          mapping.id,
          mapping.entries.map((e) => ({
            placeholder: e.placeholder,
            entityType: e.entityType,
            original: e.original,
          })),
        );

        json(res, 200, {
          sanitized,
          mappingId: mapping.id,
          detectionsCount: spans.length,
          detections,
        });
        return;
      }

      if (url.pathname === "/api/scan" && req.method === "POST") {
        const body = JSON.parse(await parseBody(req));
        const text = body.text;
        if (typeof text !== "string") {
          json(res, 400, { error: "Missing required field: text" });
          return;
        }

        const spans = pipeline.detect(text);
        const summary: Partial<Record<EntityType, number>> = {};
        for (const span of spans) {
          summary[span.entityType] = (summary[span.entityType] ?? 0) + 1;
        }

        json(res, 200, {
          totalDetections: spans.length,
          summary,
          detections: spans.map((s) => ({
            type: s.entityType,
            text: s.text,
            position: { start: s.start, end: s.end },
            confidence: s.confidence,
            source: s.source,
          })),
        });
        return;
      }

      if (url.pathname === "/api/unsanitize" && req.method === "POST") {
        const body = JSON.parse(await parseBody(req));
        const { text, mappingId } = body;
        if (typeof text !== "string" || typeof mappingId !== "string") {
          json(res, 400, { error: "Missing required fields: text, mappingId" });
          return;
        }

        const mapping = mapper.getMapping(mappingId);
        if (!mapping) {
          json(res, 404, {
            error: "Mapping not found or expired. The vault entry may have been evicted.",
          });
          return;
        }

        const result = unsanitize(text, mapping);

        history.record(
          "unsanitize",
          text,
          result.restored,
          result.replacements.map((r) => ({ type: r.entityType as EntityType, placeholder: r.placeholder })),
          mappingId,
          mapping.entries.map((e) => ({
            placeholder: e.placeholder,
            entityType: e.entityType,
            original: e.original,
          })),
        );

        json(res, 200, result);
        return;
      }

      if (url.pathname === "/api/history" && req.method === "GET") {
        const action = url.searchParams.get("action");
        const entries = action === "sanitize" || action === "unsanitize"
          ? history.getByAction(action)
          : history.getAll();
        json(res, 200, { total: entries.length, entries });
        return;
      }

      if (url.pathname === "/api/history" && req.method === "DELETE") {
        history.clear();
        json(res, 200, { message: "History cleared." });
        return;
      }

      const historyDeleteMatch = url.pathname.match(/^\/api\/history\/(\d+)$/);
      if (historyDeleteMatch && req.method === "DELETE") {
        const id = parseInt(historyDeleteMatch[1], 10);
        const deleted = history.deleteById(id);
        if (deleted) {
          json(res, 200, { message: "Entry deleted.", id });
        } else {
          json(res, 404, { error: "History entry not found." });
        }
        return;
      }

      if (url.pathname === "/api/health" && req.method === "GET") {
        json(res, 200, { status: "ok", version: "0.2.0" });
        return;
      }

      if (url.pathname === "/org-logo" && hasLogo && req.method === "GET") {
        const ext = extname(logoPath!).toLowerCase();
        const mime = MIME_TYPES[ext] ?? "application/octet-stream";
        const data = readFileSync(logoPath!);
        res.writeHead(200, {
          "Content-Type": mime,
          "Cache-Control": "public, max-age=3600",
        });
        res.end(data);
        return;
      }

      if (url.pathname === "/" || url.pathname === "/index.html") {
        serveWebUI(res, hasLogo);
        return;
      }

      json(res, 404, { error: "Not found" });
    } catch (err: any) {
      json(res, 500, { error: err.message ?? "Internal server error" });
    }
  });

  server.listen(port, () => {
    console.log(`PromptGuard HTTP server running at http://localhost:${port}`);
    console.log(`  Web UI:      http://localhost:${port}/`);
    console.log(`  API:         http://localhost:${port}/api/sanitize`);
    console.log(`               http://localhost:${port}/api/unsanitize`);
    console.log(`               http://localhost:${port}/api/scan`);
    console.log(`               http://localhost:${port}/api/history`);
    console.log(`               http://localhost:${port}/api/health`);
  });

  return server;
}
