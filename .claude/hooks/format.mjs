// PostToolUse hook (Write|Edit): Prettier + ESLint sobre el archivo tocado.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { extname, relative, resolve, sep } from "node:path";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;

let filePath;
try {
  filePath = JSON.parse(raw)?.tool_input?.file_path;
} catch {
  process.exit(0);
}
if (!filePath) process.exit(0);

const root = process.cwd();
const abs = resolve(root, filePath);
const rel = relative(root, abs);

if (!existsSync(abs) || rel.startsWith("..")) process.exit(0);
const skip = ["node_modules", ".next", "resources", ".git", ".playwright-screenshots"];
if (rel.split(sep).some((p) => skip.includes(p))) process.exit(0);

const ext = extname(abs).toLowerCase();
const prettierExts = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json", ".css", ".md", ".mdx", ".html", ".yml", ".yaml"];
const eslintExts = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"];

const run = (args) =>
  spawnSync("npx", args, { cwd: root, encoding: "utf8", shell: true });

if (prettierExts.includes(ext)) {
  const r = run(["prettier", "--write", `"${abs}"`]);
  if (r.status !== 0) {
    process.stderr.write(`Prettier falló en ${rel}:\n${r.stdout}${r.stderr}`);
    process.exit(2);
  }
}

if (eslintExts.includes(ext)) {
  const r = run(["eslint", "--fix", "--no-warn-ignored", `"${abs}"`]);
  if (r.status !== 0) {
    process.stderr.write(`ESLint errores en ${rel}:\n${r.stdout}${r.stderr}`);
    process.exit(2);
  }
}
