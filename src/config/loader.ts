import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import yaml from "js-yaml";
import type { PromptGuardConfig } from "../types.js";
import { ConfigFileSchema } from "./schema.js";

const CONFIG_FILENAMES = ["prompt-guard.yaml", "prompt-guard.yml", "prompt-guard.json"];

function findConfigFile(): string | null {
  const dirs = [
    process.cwd(),
    resolve(process.cwd(), ".config"),
    resolve(process.env.HOME ?? "~", ".config", "prompt-guard"),
  ];

  for (const dir of dirs) {
    for (const filename of CONFIG_FILENAMES) {
      const filepath = resolve(dir, filename);
      if (existsSync(filepath)) return filepath;
    }
  }

  return null;
}

export function loadConfig(): PromptGuardConfig {
  const filepath = findConfigFile();

  if (!filepath) {
    return ConfigFileSchema.parse({});
  }

  const raw = readFileSync(filepath, "utf-8");
  const ext = filepath.split(".").pop();

  let data: unknown;
  if (ext === "json") {
    data = JSON.parse(raw);
  } else {
    data = yaml.load(raw);
  }

  return ConfigFileSchema.parse(data);
}
