import { register } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC_ROOT = join(PROJECT_ROOT, "src");
const EXTENSIONS = [".ts", ".tsx", ".mts", ".cts", ".js", ".mjs", ".cjs"];

const loaderSource = `
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC_ROOT = ${JSON.stringify(SRC_ROOT)};
const EXTENSIONS = ${JSON.stringify(EXTENSIONS)};

function resolveFileCandidate(basePath) {
  if (existsSync(basePath) && statSync(basePath).isFile()) {
    return pathToFileURL(basePath).href;
  }
  for (const ext of EXTENSIONS) {
    const candidate = basePath + ext;
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href;
    }
  }
  if (existsSync(basePath) && statSync(basePath).isDirectory()) {
    for (const ext of EXTENSIONS) {
      const candidate = join(basePath, "index" + ext);
      if (existsSync(candidate) && statSync(candidate).isFile()) {
        return pathToFileURL(candidate).href;
      }
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const target = resolveFileCandidate(join(SRC_ROOT, specifier.slice(2)));
    if (target) return { url: target, shortCircuit: true };
  }

  if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    context.parentURL?.startsWith("file:")
  ) {
    const parentPath = fileURLToPath(context.parentURL);
    const candidate = resolveFileCandidate(join(parentPath, "..", specifier));
    if (candidate) return { url: candidate, shortCircuit: true };
  }

  return nextResolve(specifier, context);
}
`;

register(`data:text/javascript,${encodeURIComponent(loaderSource)}`);
