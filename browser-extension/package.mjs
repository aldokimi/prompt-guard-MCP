import { execSync } from "child_process";
import { readFileSync } from "fs";

const manifest = JSON.parse(readFileSync("dist/manifest.json", "utf-8"));
const version = manifest.version;
const outFile = `prompt-guard-extension-v${version}.zip`;

execSync(`cd dist && zip -r ../${outFile} .`, { stdio: "inherit" });
console.log(`\nPackaged → ${outFile}`);
console.log(`\nTo install in Chrome:`);
console.log(`  1. Go to chrome://extensions`);
console.log(`  2. Enable "Developer mode"`);
console.log(`  3. Drag and drop ${outFile} onto the page`);
console.log(`\nTo install in Firefox:`);
console.log(`  1. Go to about:debugging#/runtime/this-firefox`);
console.log(`  2. Click "Load Temporary Add-on"`);
console.log(`  3. Select the zip file or extract and select manifest.json`);
