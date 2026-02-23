#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerSanitizeTool } from "./tools/sanitize.js";
import { registerScanTool } from "./tools/scan.js";
import { loadConfig } from "./config/loader.js";
import { Pipeline } from "./pipeline/pipeline.js";
import { Mapper } from "./redactor/mapper.js";

const config = loadConfig();
const pipeline = new Pipeline(config);
const mapper = new Mapper();

const server = new McpServer({
  name: "prompt-guard",
  version: "0.1.0",
});

registerSanitizeTool(server, pipeline, mapper);
registerScanTool(server, pipeline);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
