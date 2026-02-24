import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Mapper } from "../redactor/mapper.js";
import { unsanitize } from "../redactor/unsanitize.js";

export function registerUnsanitizeTool(
  server: McpServer,
  mapper: Mapper,
): void {
  server.registerTool(
    "unsanitize",
    {
      title: "Unsanitize AI Response",
      description:
        "Restores original sensitive data in an AI-generated response by replacing " +
        "placeholders like [PERSON_1], [EMAIL_1] with the real values from the encrypted vault. " +
        "Requires the mappingId returned from a prior sanitize call.",
      inputSchema: {
        text: z.string().describe("The AI response text containing placeholders to restore"),
        mappingId: z.string().describe("The mapping ID from the original sanitize call"),
      },
    },
    async (args) => {
      const mapping = mapper.getMapping(args.mappingId);
      if (!mapping) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({
                error: "Mapping not found or expired. The vault entry may have been evicted.",
              }, null, 2),
            },
          ],
          isError: true,
        };
      }

      const result = unsanitize(args.text, mapping);

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    },
  );
}
