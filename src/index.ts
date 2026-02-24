#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerSanitizeTool } from "./tools/sanitize.js";
import { registerScanTool } from "./tools/scan.js";
import { registerUnsanitizeTool } from "./tools/unsanitize.js";
import { loadConfig } from "./config/loader.js";
import { Pipeline } from "./pipeline/pipeline.js";
import { Mapper } from "./redactor/mapper.js";
import { startHttpServer } from "./http/server.js";

const args = process.argv.slice(2);
const modeFlag = args.indexOf("--mode");
const mode = modeFlag !== -1 && args[modeFlag + 1] ? args[modeFlag + 1] : "stdio";
const portFlag = args.indexOf("--port");
const port = portFlag !== -1 && args[portFlag + 1] ? parseInt(args[portFlag + 1], 10) : 3420;

const config = loadConfig();
const pipeline = new Pipeline(config);
const mapper = new Mapper();

if (mode === "http") {
  startHttpServer(pipeline, mapper, port, config);
} else {
  const server = new McpServer({
    name: "prompt-guard",
    version: "0.1.0",
  });

  registerSanitizeTool(server, pipeline, mapper);
  registerScanTool(server, pipeline);
  registerUnsanitizeTool(server, mapper);

  const transport = new StdioServerTransport();
  server.connect(transport).catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
  });
}
