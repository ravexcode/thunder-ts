// Copy the ThunderTS repo into ./template so it ships inside the npm package.
// Uses `git ls-files`, so anything git ignores (node_modules, dist, .env, *.db) stays out.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(pkgDir, "../..");
const out = path.join(pkgDir, "template");

/** Repo files that belong to ThunderTS itself, not to a generated app. */
const EXCLUDE = [
  /^packages\/create-thunder-ts\//,
  /^apps\/docs\//,
  /^scripts\/install\.(sh|ps1)$/,
];

// npm drops these names from published packages, so ship them renamed.
const RENAME = { ".gitignore": "_gitignore", ".npmrc": "_npmrc" };

const GETTING_STARTED = `## Getting started

\`\`\`bash
pnpm dev                 # web on :3000, API on :3001
\`\`\`

Open http://localhost:3000. In dev, Vite proxies \`/api\` to Fastify.

If you created the app with \`--no-install\`, run this first:

\`\`\`bash
pnpm install
pnpm --filter @thunderts/core build
pnpm db:migrate
\`\`\`

`;

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
  cwd: repoRoot,
  encoding: "utf8",
})
  .split("\n")
  .filter(Boolean)
  .filter((f) => !EXCLUDE.some((re) => re.test(f)))
  .filter((f) => fs.existsSync(path.join(repoRoot, f)));

fs.rmSync(out, { recursive: true, force: true });
for (const file of files) {
  const base = path.basename(file);
  const target = path.join(out, path.dirname(file), RENAME[base] ?? base);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(repoRoot, file), target);
}

// The generated app's root script must not point at the removed installer.
const rootPkgPath = path.join(out, "package.json");
const rootPkg = JSON.parse(fs.readFileSync(rootPkgPath, "utf8"));
delete rootPkg.scripts.bootstrap;
fs.writeFileSync(rootPkgPath, `${JSON.stringify(rootPkg, null, 2)}\n`);

// Drop references to this package from the copied workspace files.
const edit = (file, fn) => {
  const full = path.join(out, file);
  fs.writeFileSync(full, fn(fs.readFileSync(full, "utf8")));
};
edit("jest.config.js", (s) =>
  s.replace(/\s*"<rootDir>\/packages\/create-thunder-ts",/, "").replace(/,\s*"<rootDir>\/apps\/docs"/, ""),
);
edit("eslint.config.js", (s) => s.replace(/\s*"packages\/create-thunder-ts\/template\/\*\*",/, ""));
edit("pnpm-lock.yaml", (s) =>
  s
    .replace(/\n {2}packages\/create-thunder-ts:\n(?: {4,}.*\n|\n(?= {4}))*/, "\n")
    .replace(/\n {2}apps\/docs:\n(?: {4,}.*\n|\n(?= {4}))*/, "\n"),
);
// The README's install section is about this repo; a generated app is already installed.
edit("README.md", (s) =>
  s
    .replace(/## Install\n[\s\S]*?(?=## Routes)/, GETTING_STARTED)
    .replace(/^\| `pnpm bootstrap` .*\n/m, "")
    // The docs site stays in the ThunderTS repo.
    .replace(/## Docs\n[\s\S]*?(?=## )/, "")
    .replace(/^.*apps\/docs.*\n/gm, "")
    .replace(", API (3001) and docs (3002)", " and API (3001)")
    .replace(" and is shared by the web app and the docs", ""),
);

console.log(`template: ${files.length} files copied to ${path.relative(process.cwd(), out) || "."}`);
