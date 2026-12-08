// Jest transformer: ThunderTS auto-imports, then SWC.
// Jest does not run Vite, so this adds the same imports the Vite plugin adds.
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { join } from "node:path";
import swcJest from "@swc/jest";

const importers = new Map();

/** The auto-importer for one app, loaded from that app's @thunderts/core build. */
function importerFor(rootDir) {
  let importer = importers.get(rootDir);
  if (!importer) {
    // Node 22.12+ can require() ES modules, which keeps this transformer synchronous.
    const { createAutoImporter } = createRequire(join(rootDir, "package.json"))("@thunderts/core/auto-imports");
    importer = createAutoImporter({ root: rootDir });
    importers.set(rootDir, importer);
  }
  return importer;
}

export default {
  createTransformer(swcOptions) {
    const swc = swcJest.createTransformer(swcOptions);
    const inject = (source, path, options) =>
      importerFor(options.config.rootDir).transform(source, path)?.code ?? source;
    return {
      canInstrument: swc.canInstrument,
      // The auto-import list is part of the key, so adding a name re-transforms the files.
      getCacheKey: (source, path, options) =>
        createHash("sha1")
          .update([...importerFor(options.config.rootDir).names].join(","))
          .update(swc.getCacheKey(source, path, options))
          .digest("hex"),
      process: (source, path, options) => swc.process(inject(source, path, options), path, options),
    };
  },
};
