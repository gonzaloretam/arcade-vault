// Hook PostToolUse (Write|Edit): Prettier + ESLint --fix sobre el archivo escrito.
// Exit 2 devuelve los errores a Claude para que los corrija.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const input = JSON.parse(readFileSync(0, "utf8"));
const filePath = input.tool_response?.filePath ?? input.tool_input?.file_path;
if (!filePath) process.exit(0);

const file = path.resolve(root, filePath);
const relative = path.relative(root, file);
const isOutside = relative.startsWith("..") || path.isAbsolute(relative);
if (isOutside || !existsSync(file)) process.exit(0);

function run(bin, args) {
  const result = spawnSync(
    process.execPath,
    [path.join(root, "node_modules", bin), ...args],
    { cwd: root, encoding: "utf8" },
  );
  if (result.status === 0) return true;
  console.error(result.error?.message ?? `${result.stdout}${result.stderr}`);
  return false;
}

let ok = run("prettier/bin/prettier.cjs", [
  "--write",
  "--ignore-unknown",
  "--log-level=warn",
  relative,
]);

if (/\.(jsx?|tsx?|mjs|cjs|mts|cts)$/.test(file)) {
  ok =
    run("eslint/bin/eslint.js", ["--fix", "--no-warn-ignored", relative]) && ok;
}

process.exit(ok ? 0 : 2);
