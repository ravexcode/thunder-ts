import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  createUnimport,
  excludeRE,
  importAsRE,
  matchRE,
  separatorRE,
  stripCommentsAndStrings,
  type Import,
  type InlinePreset,
} from "unimport";

/**
 * Names every ThunderTS frontend file can use without an import. Preact hooks, the
 * framework's components and hooks, and whatever packages declare under
 * `"thunderts": { "autoImport": ... }` in their package.json (like `@thunderts/ui`).
 */
export const preactPresets: InlinePreset[] = [
  {
    from: "preact/hooks",
    imports: [
      "useState",
      "useEffect",
      "useLayoutEffect",
      "useMemo",
      "useCallback",
      "useRef",
      "useReducer",
      "useContext",
      "useId",
      "useErrorBoundary",
      "useImperativeHandle",
      "useDebugValue",
    ],
  },
  { from: "preact", imports: ["createContext", "createRef", "cloneElement", "toChildArray", "Fragment"] },
  {
    from: "preact",
    type: true,
    imports: ["ComponentChildren", "ComponentType", "FunctionComponent", "VNode", "RefObject", "Ref", "TargetedEvent"],
  },
];

export const coreClientImports = [
  "Link",
  "ThunderImage",
  "Script",
  "Form",
  "useRouter",
  "usePathname",
  "useSearchParams",
  "useParams",
  "useLocation",
  "useRoute",
  "useMetadata",
  "redirect",
  "notFound",
  "ApiError",
  "createApi",
  "defineRoutes",
  "createApp",
] as const;

export const coreClientTypes = [
  "PageProps",
  "Metadata",
  "LinkProps",
  "ThunderImageProps",
  "ImageLoader",
  "ScriptProps",
  "FormProps",
  "AppRouter",
] as const;

export const corePresets: InlinePreset[] = [
  { from: "@thunderts/core/client", imports: [...coreClientImports] },
  { from: "@thunderts/core/client", type: true, imports: [...coreClientTypes] },
];

/** Shape of `"thunderts": { "autoImport": ... }` in a package's package.json. */
export interface PackageAutoImport {
  /** Values (components, functions). */
  imports?: string[];
  /** Types. */
  types?: string[];
  /** Module to import from. Defaults to the package name. */
  from?: string;
}

interface PackageJson {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  thunderts?: { autoImport?: PackageAutoImport };
}

function readJson(file: string): PackageJson | undefined {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as PackageJson;
  } catch {
    return undefined;
  }
}

/** Find `node_modules/<name>/package.json` from `root` upwards. */
function findPackageJson(root: string, name: string): string | undefined {
  let dir = root;
  for (;;) {
    const file = join(dir, "node_modules", name, "package.json");
    if (existsSync(file)) return file;
    const parent = dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}

/** Presets declared by the app's dependencies. */
export function packagePresets(root: string): InlinePreset[] {
  const app = readJson(join(root, "package.json"));
  if (!app) return [];
  const names = Object.keys({ ...app.dependencies, ...app.devDependencies });
  const presets: InlinePreset[] = [];
  for (const name of names) {
    const file = findPackageJson(root, name);
    const declared = file ? readJson(file)?.thunderts?.autoImport : undefined;
    if (!declared) continue;
    const from = declared.from ?? name;
    if (declared.imports?.length) presets.push({ from, imports: declared.imports });
    if (declared.types?.length) presets.push({ from, type: true, imports: declared.types });
  }
  return presets;
}

export interface AutoImportOptions {
  /** App root: the folder with its package.json. */
  root: string;
  /** More imports, in unimport's format. */
  imports?: Import[];
}

const SOURCE = /\.(?:[cm]?[jt]sx?)$/;

/** Files the auto-importer rewrites: app source, never dependencies or declaration files. */
export function shouldTransform(id: string): boolean {
  const file = id.split("?")[0];
  return SOURCE.test(file) && !file.endsWith(".d.ts") && !file.includes("/node_modules/");
}

export interface AutoImporter {
  /**
   * Add missing imports to a file. `null` when nothing changed. Synchronous, so Jest can
   * use it too. Imports go on the first line, so line numbers stay the same.
   */
  transform: (code: string, id: string) => { code: string } | null;
  /** Names that need no import, mapped to their module. */
  names: ReadonlyMap<string, string>;
  /** Contents of `thunder-env.d.ts`. */
  declarations: () => Promise<string>;
  /** Write `thunder-env.d.ts` into the app root when it changed. Returns the path. */
  writeDeclarations: () => Promise<string>;
}

export const DECLARATIONS_FILE = "thunder-env.d.ts";

/** Identifiers the file declares or imports itself. Those are never auto-imported. */
function declaredNames(code: string): Set<string> {
  const names = new Set<string>();
  for (const regex of excludeRE) {
    for (const match of code.matchAll(regex)) {
      for (const segment of [...(match[1]?.split(separatorRE) ?? []), ...(match[2]?.split(separatorRE) ?? [])]) {
        const name = segment.replace(importAsRE, "").trim();
        if (name) names.add(name);
      }
    }
  }
  return names;
}

const JSX_TAG = /<\s*([A-Z][\w$]*)(?=[\s/>.])/g;

/** Add `import { ... } from "..."` for every known name the code uses without declaring it. */
export function injectImports(code: string, names: ReadonlyMap<string, string>): string | null {
  const stripped = stripCommentsAndStrings(code);
  const declared = declaredNames(stripped);
  const byModule = new Map<string, Set<string>>();
  const use = (name: string) => {
    const from = names.get(name);
    if (!from || declared.has(name)) return;
    let set = byModule.get(from);
    if (!set) byModule.set(from, (set = new Set()));
    set.add(name);
  };
  for (const match of stripped.matchAll(matchRE)) {
    if (match[1] === ".") continue;
    // `{ key: value }` and labels are not references.
    const next = stripped[(match.index ?? 0) + match[0].length];
    const before = stripped[(match.index ?? 0) - 1];
    if (next === ":" && !["?", "case"].includes(match[1].trim()) && before !== ":") continue;
    use(match[2]);
  }
  // JSX components: `<Link href=...>` and `<Card.Title>`.
  for (const match of stripped.matchAll(JSX_TAG)) use(match[1]);
  if (byModule.size === 0) return null;
  const header = [...byModule]
    .map(([from, set]) => `import { ${[...set].sort().join(", ")} } from ${JSON.stringify(from)};`)
    .join("");
  return header + code;
}

export function createAutoImporter(options: AutoImportOptions): AutoImporter {
  const presets = [...preactPresets, ...corePresets, ...packagePresets(options.root)];
  const unimport = createUnimport({ presets, imports: options.imports ?? [] });

  const names = new Map<string, string>();
  for (const preset of presets) {
    if ("type" in preset && preset.type) continue;
    for (const name of preset.imports) if (typeof name === "string") names.set(name, preset.from);
  }
  for (const item of options.imports ?? []) {
    if (!item.type) names.set(item.as ?? item.name, item.from);
  }

  const declarations = async () => {
    const body = await unimport.generateTypeDeclarations();
    return `/* eslint-disable */\n// Generated by ThunderTS: globals that need no import. Do not edit.\n// It is rewritten when the dev server or a build starts.\n${body}\n`;
  };

  return {
    names,
    transform(code, id) {
      if (!shouldTransform(id)) return null;
      const out = injectImports(code, names);
      return out === null ? null : { code: out };
    },
    declarations,
    async writeDeclarations() {
      const file = join(options.root, DECLARATIONS_FILE);
      const next = await declarations();
      const current = existsSync(file) ? readFileSync(file, "utf8") : undefined;
      if (current !== next) writeFileSync(file, next);
      return file;
    },
  };
}
