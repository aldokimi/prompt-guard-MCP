import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Pipeline } from "../pipeline/pipeline.js";
import type { Mapper } from "../redactor/mapper.js";
import { redact } from "../redactor/redactor.js";

export function registerSanitizeTool(
  server: McpServer,
  pipeline: Pipeline,
  mapper: Mapper,
): void {
  server.registerTool(
    "sanitize",
    {
      title: "Sanitize Prompt",
      description:
        "Detects and redacts sensitive data (PII, credentials, internal URLs) from text, " +
        "replacing them with typed placeholders like [EMAIL_1], [PERSON_2]. " +
        "Use this before sending prompts to external AI tools.",
      inputSchema: {
        text: z.string().describe("The text to sanitize"),
      },
    },
    async (args) => {
      const spans = pipeline.detect(args.text);

      if (spans.length === 0) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({
                sanitized: args.text,
                detectionsCount: 0,
                message: "No sensitive data detected.",
              }, null, 2),
            },
          ],
        };
      }

      const mapping = mapper.createMapping(spans);
      const sanitized = redact(args.text, spans, mapping);

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              sanitized,
              mappingId: mapping.id,
              detectionsCount: spans.length,
              detections: spans.map((s) => ({
                type: s.entityType,
                placeholder: mapping.entries.find(
                  (e) => e.original === s.text,
                )?.placeholder,
              })),
            }, null, 2),
          },
        ],
      };
    },
  );
}
