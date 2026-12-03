import fs from "node:fs";
import path from "node:path";

const ROOTS = ["src", "netlify", "tests"];
const EXTS = new Set([".js", ".jsx", ".mjs"]);

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (EXTS.has(path.extname(entry.name))) files.push(full);
  }
  return files;
}

const files = ROOTS.flatMap((r) => walk(r));
const errors = [];

for (const file of files) {
  const content = fs.readFileSync(file, "utf8");
  const importRe = /import\s+(?:[^'"]*from\s+)?["'](\.[^"']+)["']/g;
  let match;
  while ((match = importRe.exec(content)) !== null) {
    const target = match[1];
    const base = path.resolve(path.dirname(file), target);
    const candidates = [base, `${base}.js`, `${base}.jsx`, `${base}.mjs`, path.join(base, "index.js")];
    if (!candidates.some((c) => fs.existsSync(c))) {
      errors.push(`${file}: broken relative import "${target}"`);
    }
  }
}

if (errors.length > 0) {
  console.error("Lint errors found:\n" + errors.join("\n"));
  process.exit(1);
}

console.log(`Lint passed: checked ${files.length} source files.`);
