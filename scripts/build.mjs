import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(root, "dist");

fs.rmSync(distDir, { recursive: true, force: true });

// Locate TypeScript compiler (local or parent workspace)
const tscCandidates = [
  path.join(root, "node_modules", "typescript", "bin", "tsc"),
  path.join(root, "..", "gateway", "node_modules", "typescript", "bin", "tsc"),
  path.join(root, "..", "web", "node_modules", "typescript", "bin", "tsc"),
];
const tscBin = tscCandidates.find((p) => fs.existsSync(p));
if (!tscBin) {
  throw new Error("TypeScript compiler (tsc) not found. Install typescript as a devDependency or run in workspace.");
}

execFileSync(process.execPath, [tscBin, "-p", path.join(root, "tsconfig.json")], { stdio: "inherit" });
execFileSync(process.execPath, [tscBin, "-p", path.join(root, "tsconfig.cjs.json")], { stdio: "inherit" });

// Rename CJS outputs .js -> .cjs and .d.ts -> .d.cts, rewriting relative specifiers
const cjsDir = path.join(distDir, "cjs");
for (const file of fs.readdirSync(cjsDir)) {
  const full = path.join(cjsDir, file);
  if (file.endsWith(".js")) {
    let code = fs.readFileSync(full, "utf8");
    code = code.replace(/require\("(\.\/[^"]+?)\.js"\)/g, 'require("$1.cjs")');
    code = code.replace(/require\("(\.\/[^".]+)"\)/g, 'require("$1.cjs")');
    fs.writeFileSync(full.replace(/\.js$/, ".cjs"), code, "utf8");
    fs.unlinkSync(full);
  } else if (file.endsWith(".d.ts")) {
    let dts = fs.readFileSync(full, "utf8");
    dts = dts.replace(/(from\s+["'])(\.\/[^"']+?)\.js(["'])/g, "$1$2.cjs$3");
    dts = dts.replace(/(import\(["'])(\.\/[^"']+?)\.js(["']\))/g, "$1$2.cjs$3");
    fs.writeFileSync(full.replace(/\.d\.ts$/, ".d.cts"), dts, "utf8");
    fs.unlinkSync(full);
  }
}

console.log("Built dist/esm and dist/cjs successfully.");
