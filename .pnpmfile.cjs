// TypeScript 7 (native) has no JavaScript compiler API, which typescript-eslint
// needs for type-aware linting. Give the typescript-eslint packages the official
// TypeScript 6 API package (@typescript/typescript6) instead. The rest of the
// repo keeps compiling with TypeScript 7.
const TS6 = "npm:@typescript/typescript6@^6.0.2";
const NEEDS_TS_API = /^(@typescript-eslint\/|typescript-eslint$|ts-api-utils$)/;

function readPackage(pkg) {
  if (NEEDS_TS_API.test(pkg.name) && pkg.peerDependencies?.typescript) {
    delete pkg.peerDependencies.typescript;
    if (pkg.peerDependenciesMeta) delete pkg.peerDependenciesMeta.typescript;
    pkg.dependencies = { ...pkg.dependencies, typescript: TS6 };
  }
  return pkg;
}

module.exports = { hooks: { readPackage } };
