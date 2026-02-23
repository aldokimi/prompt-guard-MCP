import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Pipeline } from "../pipeline/pipeline.js";
import type { EntityType } from "../types.js";

export function registerScanTool(
  server: McpServer,
  pipeline: Pipeline,
): void {
  server.registerTool(
    "scan",
    {
      title: "Scan for Sensitive Data",
      description:
        "Scans text for sensitive data without redacting it. " +
        "Returns a report of all detected entities, their types, positions, and confidence scores. " +
        "Use this to preview what would be redacted before calling sanitize.",
      inputSchema: {
        text: z.string().describe("The text to scan for sensitive data"),
      },
    },
    async (args) => {
      const spans = pipeline.detect(args.text);

      const summary: Partial<Record<EntityType, number>> = {};
      for (const span of spans) {
        summary[span.entityType] = (summary[span.entityType] ?? 0) + 1;
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              totalDetections: spans.length,
              summary,
              detections: spans.map((s) => ({
                type: s.entityType,
                text: s.text,
                position: { start: s.start, end: s.end },
                confidence: s.confidence,
                source: s.source,
              })),
            }, null, 2),
          },
        ],
      };
    },
  );
}
