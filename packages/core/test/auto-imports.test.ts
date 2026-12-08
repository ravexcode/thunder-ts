import { describe, expect, it } from "@jest/globals";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as client from "../src/client/index.js";
import {
  coreClientImports,
  createAutoImporter,
  injectImports,
  packagePresets,
  shouldTransform,
} from "../src/auto-imports.js";

const names = new Map([
  ["useState", "preact/hooks"],
  ["useEffect", "preact/hooks"],
  ["Link", "@thunderts/core/client"],
  ["Button", "@thunderts/ui"],
]);

describe("injectImports", () => {
  it("imports hooks and JSX components the file uses", () => {
    const code = `export default function A() {\n  const [n] = useState(0);\n  return <Link href="/">{n}<Button /></Link>;\n}`;
    const out = injectImports(code, names)!;
    expect(out).toContain(`import { useState } from "preact/hooks";`);
    expect(out).toContain(`import { Link } from "@thunderts/core/client";`);
    expect(out).toContain(`import { Button } from "@thunderts/ui";`);
    // Imports go on line 1, so line numbers are unchanged.
    expect(out.split("\n")).toHaveLength(code.split("\n").length);
  });

  it("skips names the file declares or imports itself", () => {
    const code = `import { Link } from "./my-link";\nconst useState = 1;\nexport const x = <Link />; useState;`;
    expect(injectImports(code, names)).toBeNull();
  });

  it("ignores strings, comments, properties and object keys", () => {
    const code = `// useEffect\nconst s = "useState"; obj.Link; const o = { Button: 1 };`;
    expect(injectImports(code, names)).toBeNull();
  });
});

describe("createAutoImporter", () => {
  it("only rewrites app source files", () => {
    expect(shouldTransform("/app/src/page.tsx")).toBe(true);
    expect(shouldTransform("/app/src/page.tsx?v=1")).toBe(true);
    expect(shouldTransform("/app/node_modules/x/index.js")).toBe(false);
    expect(shouldTransform("/app/src/env.d.ts")).toBe(false);
    expect(shouldTransform("/app/src/app.css")).toBe(false);
  });

  it("reads auto-imports declared by dependencies", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "thunder-ai-"));
    fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ dependencies: { "kit": "1.0.0" } }));
    fs.mkdirSync(path.join(root, "node_modules", "kit"), { recursive: true });
    fs.writeFileSync(
      path.join(root, "node_modules", "kit", "package.json"),
      JSON.stringify({ name: "kit", thunderts: { autoImport: { imports: ["Fancy"], types: ["FancyProps"] } } }),
    );

    expect(packagePresets(root)).toEqual([
      { from: "kit", imports: ["Fancy"] },
      { from: "kit", type: true, imports: ["FancyProps"] },
    ]);

    const importer = createAutoImporter({ root });
    expect(importer.transform("export const a = <Fancy />;", path.join(root, "src/a.tsx"))?.code).toContain(
      `import { Fancy } from "kit";`,
    );
    const dts = await importer.declarations();
    expect(dts).toContain("const Fancy: typeof import('kit').Fancy");
    expect(dts).toContain("FancyProps");
    expect(dts).toContain("const useState: typeof import('preact/hooks').useState");
    fs.rmSync(root, { recursive: true, force: true });
  });

  it("lists only names @thunderts/core/client exports", () => {
    for (const name of coreClientImports) expect(client).toHaveProperty(name);
  });
});
