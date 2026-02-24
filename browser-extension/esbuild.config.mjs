import * as esbuild from "esbuild";
import { cpSync, existsSync } from "fs";

const watch = process.argv.includes("--watch");

const sharedConfig = {
  bundle: true,
  minify: !watch,
  sourcemap: watch,
  target: "es2022",
  format: "esm",
};

async function build() {
  // Content script
  await esbuild.build({
    ...sharedConfig,
    entryPoints: ["src/content/index.ts"],
    outfile: "dist/content.js",
    format: "iife",
  });

  // Service worker
  await esbuild.build({
    ...sharedConfig,
    entryPoints: ["src/background/service-worker.ts"],
    outfile: "dist/service-worker.js",
    format: "iife",
  });

  // Popup
  await esbuild.build({
    ...sharedConfig,
    entryPoints: ["src/popup/popup.ts"],
    outfile: "dist/popup.js",
    format: "iife",
  });

  // Copy static files
  cpSync("src/popup/popup.html", "dist/popup.html");
  cpSync("src/popup/popup.css", "dist/popup.css");
  cpSync("manifest.json", "dist/manifest.json");

  if (existsSync("icons")) {
    cpSync("icons", "dist/icons", { recursive: true });
  }

  console.log("Build complete → dist/");
}

build().catch((e) => {
  console.error(e);
  process.exit(1);
});
