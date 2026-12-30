import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

export function runHeadings() {
  const source = readFileSync(new URL("../src/small-things/react/headings.tsx", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const exports = {};
  new Function("require", "exports", outputText)(createRequire(import.meta.url), exports);
  return exports;
}
