#!/usr/bin/env node
// Zero-dependency package audit for an unpacked HTML5 game build.
// Usage: node package-audit.mjs <build-dir> [--max-total-mb N] [--max-files N]
// Reports structure problems that commonly cause portal rejections.
// Exit codes: 0 ok, 1 problems found, 2 usage error.
import { readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const args = process.argv.slice(2);
const dir = args[0];
if (!dir || dir.startsWith("--")) {
  console.error("usage: node package-audit.mjs <build-dir> [--max-total-mb N] [--max-files N]");
  process.exit(2);
}
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? Number(args[i + 1]) : fallback;
};
const maxTotalMb = opt("--max-total-mb", 50);
const maxFiles = opt("--max-files", 1000);

if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  console.error(`not a directory: ${dir}`);
  process.exit(2);
}

const problems = [];
const warnings = [];
let files = 0;
let bytes = 0;

function walk(current) {
  for (const entry of readdirSync(current, { withFileTypes: true })) {
    const path = join(current, entry.name);
    const rel = relative(dir, path);
    if (entry.isDirectory()) { walk(path); continue; }
    files += 1;
    bytes += statSync(path).size;
    if (/\.map$/i.test(entry.name)) warnings.push(`source map shipped: ${rel}`);
    if (entry.name === ".DS_Store" || entry.name === "Thumbs.db") problems.push(`OS junk file: ${rel}`);
    if (/[^\x00-\x7F]/.test(entry.name) || /\s/.test(entry.name)) warnings.push(`non-ASCII or space in filename: ${rel}`);
    if (entry.name !== entry.name.toLowerCase()) warnings.push(`uppercase in filename (case-sensitive hosts): ${rel}`);
  }
}
walk(dir);

if (!existsSync(join(dir, "index.html"))) {
  problems.push("index.html missing at package root (wrapper folder?)");
}
const totalMb = bytes / (1024 * 1024);
if (totalMb > maxTotalMb) problems.push(`total size ${totalMb.toFixed(1)} MB exceeds budget ${maxTotalMb} MB`);
if (files > maxFiles) problems.push(`file count ${files} exceeds budget ${maxFiles}`);

console.log(`files: ${files}, total: ${totalMb.toFixed(2)} MB`);
for (const w of warnings) console.log(`warn: ${w}`);
for (const p of problems) console.log(`FAIL: ${p}`);
console.log(problems.length ? "package audit: FAILED" : "package audit: ok");
process.exit(problems.length ? 1 : 0);
