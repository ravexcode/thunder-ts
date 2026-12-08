# Linting and type checks

```bash
pnpm typecheck   # TypeScript 7 in every package
pnpm lint        # ESLint with type-aware rules
pnpm lint:fix
pnpm check       # typecheck, lint, test
```

## Type-aware ESLint

`eslint.config.js` uses the `recommendedTypeChecked` and `stylisticTypeChecked` sets from typescript-eslint. These rules run the TypeScript checker, so they catch problems plain linting cannot see:

- promises that are never awaited (`no-floating-promises`)
- async functions passed where a sync callback is expected (`no-misused-promises`)
- values typed `any` flowing into typed code (`no-unsafe-*`)
- type assertions that change nothing

Imports must use `import type` for types, and React hooks rules apply to Preact hooks.

## Why there are two TypeScript versions

TypeScript 7 is the native compiler and has no JavaScript API. typescript-eslint needs that API.

`.pnpmfile.cjs` gives the typescript-eslint packages Microsoft's official `@typescript/typescript6` package as their `typescript`. Everything else compiles with TypeScript 7.

> **Tip:** When typescript-eslint supports TypeScript 7, delete `.pnpmfile.cjs` and run `pnpm install`.

## CI

`.github/workflows/ci.yml` runs on every push and pull request: install with a frozen lockfile, build core, typecheck, lint, test and build.
