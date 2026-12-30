import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const blank = (text) => text.replace(/[^\n]/g, " ");

// shortcut: a regex reader instead of a CSS parser dependency, swap in a parser if a stylesheet needs a semicolon inside an unquoted url().
export function readCss(css) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, blank);
  const declarations = [];
  const blocks = [];
  const open = [];
  for (const match of source.matchAll(/((?:"[^"]*"|'[^']*'|[^{};"'])*)([{};]|$)/g)) {
    const text = match[1].trim();
    const line = source.slice(0, match.index + match[1].search(/\S|$/)).split("\n").length;
    if (match[2] === "{") {
      blocks.push({ prelude: text, line, within: [...open] });
      open.push(text);
      continue;
    }
    const [, name, value] = text.match(/^([\w-]+)\s*:\s*([\s\S]*)$/) ?? [];
    if (name) declarations.push({ name, value, line, within: [...open] });
    if (match[2] === "}") open.pop();
  }
  return { declarations, blocks };
}

export function readSources(root) {
  const files = readdirSync(path.join(root, "src"), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && (/\.(css|astro|mdx|[jt]s|mjs)$/.test(e.name) || (e.name.endsWith(".html") && e.parentPath.endsWith("small-things/code"))))
    .map((e) => path.join(e.parentPath, e.name));
  return Object.fromEntries(files.map((f) => [path.relative(root, f).split(path.sep).join("/"), readFileSync(f, "utf8")]));
}
