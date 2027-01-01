import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEV_PAGES = { "/accessibility": "./src/dev/accessibility.astro" };
const DEV_REPLACEMENTS = { "/labs/raised-button": "./src/dev/raised-button/page.astro" };
const SRC = path.join(import.meta.dirname, "../src"), DEV = path.join(SRC, "dev");
const PUBLIC = ["components", "content", "pages", "scripts", "site", "small-things", "styles"];
const SOURCE = /\.(astro|css|html|json|md|svg|ts|js)$/;

const TEXT = /\.(html|css|m?js|json|xml|txt|svg|webmanifest)$/;
const linkTo = (address) => new RegExp(`(?<![\\w/-])(?:(?:https?:)?//(?:www\\.)?thejase\\.com)?${address}(?![\\w-])`);

const readAll = async (folder) => (await Promise.all((await readdir(folder, { recursive: true })).filter((file) => SOURCE.test(file)).map((file) => readFile(path.join(folder, file), "utf8")))).join("\n");

const RUN_OF_WORDS = /[A-Z][\w ,.:-]{29,}/g, NAME_IN_CODE = /--[a-z_][\w-]{7,}|\blesson-[a-z]+/g;
export async function marksOf(folder = path.join(DEV, "raised-button")) {
  const [own, ...others] = await Promise.all([readAll(folder), ...PUBLIC.map((name) => readAll(path.join(SRC, name)))]), known = others.join("\n");
  const words = own.match(RUN_OF_WORDS), names = own.match(NAME_IN_CODE);
  return [...new Set([...words, ...names])].filter((mark) => !known.includes(mark));
}

export const devPages = {
  name: "dev-pages",
  hooks: {
    "astro:config:setup": ({ command, injectRoute }) => {
      if (command === "dev") for (const [pattern, entrypoint] of Object.entries({ ...DEV_PAGES, ...DEV_REPLACEMENTS })) injectRoute({ pattern, entrypoint });
    },
    "astro:build:done": async ({ dir }) => {
      const root = fileURLToPath(dir);
      const files = (await readdir(root, { recursive: true, withFileTypes: true }))
        .filter((entry) => entry.isFile())
        .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"));
      const problems = [], marks = await marksOf();
      for (const file of files) {
        const text = TEXT.test(file) ? await readFile(path.join(root, file), "utf8") : "", mark = marks.find((one) => text.includes(one));
        if (mark) problems.push(`${file} has "${mark}" from src/dev/`);
        for (const address of Object.keys(DEV_PAGES)) {
          if (new RegExp(`^${address}(/|\\.html$)`).test(`/${file}`)) problems.push(`${file} is a page for development only`);
          else if (linkTo(address).test(text)) problems.push(`${file} links to ${address}/, a page for development only`);
        }
      }
      if (problems.length) throw new Error(`the build contains what only \`pnpm dev\` may show:\n  ${problems.join("\n  ")}`);
    },
  },
};
