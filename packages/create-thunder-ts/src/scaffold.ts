import fs from "node:fs";
import path from "node:path";

/** Files stored under another name in the package, because npm strips the real name. */
const RENAMED: Record<string, string> = { _gitignore: ".gitignore", _npmrc: ".npmrc" };

export interface ScaffoldOptions {
  templateDir: string;
  targetDir: string;
  /** Becomes the root package.json name. */
  name: string;
}

/** npm package name rules, simplified: lowercase, url-safe, no leading dot or underscore. */
export function toPackageName(input: string): string {
  return (
    path
      .basename(input)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/^[._]+/, "")
      .replace(/[^a-z0-9-~._]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "thunder-app"
  );
}

/** True when the directory does not exist or holds nothing but ignorable files. */
export function isEmptyDir(dir: string): boolean {
  if (!fs.existsSync(dir)) return true;
  const ignorable = new Set([".git", ".DS_Store", "Thumbs.db", ".idea", ".vscode"]);
  return fs.readdirSync(dir).every((f) => ignorable.has(f));
}

/** Copy the template into targetDir and personalise it. */
export function scaffold({ templateDir, targetDir, name }: ScaffoldOptions): void {
  if (!fs.existsSync(path.join(templateDir, "package.json"))) {
    throw new Error(`Template not found at ${templateDir}`);
  }
  copyDir(templateDir, targetDir);

  const pkgPath = path.join(targetDir, "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8")) as Record<string, unknown>;
  pkg.name = name;
  pkg.version = "0.1.0";
  fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);

  const envExample = path.join(targetDir, "apps/api/.env.example");
  const env = path.join(targetDir, "apps/api/.env");
  if (fs.existsSync(envExample) && !fs.existsSync(env)) fs.copyFileSync(envExample, env);
}

function copyDir(from: string, to: string): void {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, RENAMED[entry.name] ?? entry.name);
    if (entry.isDirectory()) copyDir(src, dest);
    else fs.copyFileSync(src, dest);
  }
}
