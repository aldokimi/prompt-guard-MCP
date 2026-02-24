import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { resolve, extname } from "node:path";
import type { Pipeline } from "../pipeline/pipeline.js";
import { redact } from "../redactor/redactor.js";
import { unsanitize } from "../redactor/unsanitize.js";
import type { EntityType, PromptGuardConfig } from "../types.js";
import { serveWebUI } from "./ui.js";
import { SessionManager } from "./session.js";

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

function corsHeaders(req: IncomingMessage): Record<string, string> {
  const origin = req.headers.origin ?? "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Credentials": "true",
  };
}

function json(res: ServerResponse, status: number, data: unknown, req: IncomingMessage) {
  const headers = { "Content-Type": "application/json", ...corsHeaders(req) };
  res.writeHead(status, headers);
  res.end(JSON.stringify(data, null, 2));
}

function cors(res: ServerResponse, req: IncomingMessage) {
  res.writeHead(204, corsHeaders(req));
  res.end();
}

export function startHttpServer(pipeline: Pipeline, port: number, config?: PromptGuardConfig) {
  const sessions = new SessionManager();

  const logoPath = config?.organizationProfileLogo
    ? resolve(process.cwd(), config.organizationProfileLogo)
    : null;
  const hasLogo = logoPath !== null && existsSync(logoPath);

  const server = createServer(async (req, res) => {
    try {
      if (req.method === "OPTIONS") {
        cors(res, req);
        return;
      }

      const url = new URL(req.url ?? "/", `http://localhost:${port}`);

      if (url.pathname === "/api/sanitize" && req.method === "POST") {
        const session = sessions.getOrCreate(req, res);
        const body = JSON.parse(await parseBody(req));
        const text = body.text;
        if (typeof text !== "string") {
          json(res, 400, { error: "Missing required field: text" }, req);
          return;
        }

        const spans = pipeline.detect(text);

        if (spans.length === 0) {
          session.history.record("sanitize", text, text, []);
          json(res, 200, {
            sanitized: text,
            detectionsCount: 0,
            message: "No sensitive data detected.",
          }, req);
          return;
        }

        const mapping = session.mapper.createMapping(spans);
        const sanitized = redact(text, spans, mapping);

        const detections = spans.map((s, i) => ({
          type: s.entityType,
          placeholder: mapping.entries[i]?.placeholder ?? "",
          confidence: s.confidence,
        }));

        session.history.record(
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
        }, req);
        return;
      }

      if (url.pathname === "/api/scan" && req.method === "POST") {
        const body = JSON.parse(await parseBody(req));
        const text = body.text;
        if (typeof text !== "string") {
          json(res, 400, { error: "Missing required field: text" }, req);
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
        }, req);
        return;
      }

      if (url.pathname === "/api/unsanitize" && req.method === "POST") {
        const session = sessions.getOrCreate(req, res);
        const body = JSON.parse(await parseBody(req));
        const { text, mappingId } = body;
        if (typeof text !== "string" || typeof mappingId !== "string") {
          json(res, 400, { error: "Missing required fields: text, mappingId" }, req);
          return;
        }

        const mapping = session.mapper.getMapping(mappingId);
        if (!mapping) {
          json(res, 404, {
            error: "Mapping not found or expired. The vault entry may have been evicted.",
          }, req);
          return;
        }

        const result = unsanitize(text, mapping);

        session.history.record(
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

        json(res, 200, result, req);
        return;
      }

      if (url.pathname === "/api/history" && req.method === "GET") {
        const session = sessions.getOrCreate(req, res);
        const action = url.searchParams.get("action");
        const entries = action === "sanitize" || action === "unsanitize"
          ? session.history.getByAction(action)
          : session.history.getAll();
        json(res, 200, { total: entries.length, entries }, req);
        return;
      }

      if (url.pathname === "/api/history" && req.method === "DELETE") {
        const session = sessions.getOrCreate(req, res);
        session.history.clear();
        json(res, 200, { message: "History cleared." }, req);
        return;
      }

      const historyDeleteMatch = url.pathname.match(/^\/api\/history\/(\d+)$/);
      if (historyDeleteMatch && req.method === "DELETE") {
        const session = sessions.getOrCreate(req, res);
        const id = parseInt(historyDeleteMatch[1], 10);
        const deleted = session.history.deleteById(id);
        if (deleted) {
          json(res, 200, { message: "Entry deleted.", id }, req);
        } else {
          json(res, 404, { error: "History entry not found." }, req);
        }
        return;
      }

      if (url.pathname === "/api/health" && req.method === "GET") {
        json(res, 200, {
          status: "ok",
          version: "0.2.0",
          activeSessions: sessions.activeSessions,
        }, req);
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

      json(res, 404, { error: "Not found" }, req);
    } catch (err: any) {
      json(res, 500, { error: err.message ?? "Internal server error" }, req);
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
