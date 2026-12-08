// Shared Jest settings. Tests run as native ES modules (the repo is "type": "module"),
// TypeScript and TSX are compiled by SWC, so no TypeScript compiler API is needed.

/**
 * @param {{ environment?: "node" | "jsdom", autoImport?: boolean }} [options]
 * `autoImport` adds the imports the ThunderTS Vite plugin adds (hooks, Link, @thunderts/ui...).
 */
export function preset({ environment = "node", autoImport = false } = {}) {
  /** @type {import("jest").Config} */
  const config = {
    testEnvironment: environment,
    extensionsToTreatAsEsm: [".ts", ".tsx"],
    testMatch: ["<rootDir>/**/*.test.ts", "<rootDir>/**/*.test.tsx"],
    testPathIgnorePatterns: ["/node_modules/", "/dist/", "/template/", "/templates/"],
    // create-thunder-ts ships app templates in templates/ and template/; keep Jest out of them.
    modulePathIgnorePatterns: ["<rootDir>/template/", "<rootDir>/templates/"],
    // Source uses NodeNext-style "./file.js" imports that point at .ts files.
    moduleNameMapper: { "^(\\.{1,2}/.*)\\.js$": "$1", "^@/(.*)$": "<rootDir>/src/$1" },
    transform: {
      "^.+\\.(t|j)sx?$": [
        autoImport ? new URL("./jest.transform.js", import.meta.url).pathname : "@swc/jest",
        {
          jsc: {
            parser: { syntax: "typescript", tsx: true },
            target: "es2023",
            transform: { react: { runtime: "automatic", importSource: "preact" } },
          },
          module: { type: "es6" },
        },
      ],
    },
    collectCoverageFrom: ["src/**/*.{ts,tsx}", "!src/generated/**", "!src/**/*.d.ts"],
  };
  if (environment === "jsdom") {
    // Load the browser build of packages such as preact.
    config.testEnvironmentOptions = { customExportConditions: ["browser", "import", "default"] };
  }
  return config;
}
