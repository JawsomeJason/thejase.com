import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEV_PAGES = { "/accessibility": "./src/dev/accessibility.astro" };

const TEXT = /\.(html|css|m?js|json|xml|txt|svg|webmanifest)$/;
const linkTo = (address) => new RegExp(`(?<![\\w/-])(?:(?:https?:)?//(?:www\\.)?thejase\\.com)?${address}(?![\\w-])`);

export const devPages = {
  name: "dev-pages",
  hooks: {
    "astro:config:setup": ({ command, injectRoute }) => {
      if (command === "dev") for (const [pattern, entrypoint] of Object.entries(DEV_PAGES)) injectRoute({ pattern, entrypoint });
    },
    "astro:build:done": async ({ dir }) => {
      const root = fileURLToPath(dir);
      const files = (await readdir(root, { recursive: true, withFileTypes: true }))
        .filter((entry) => entry.isFile())
        .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"));
      const problems = [];
      for (const file of files) {
        const text = TEXT.test(file) ? await readFile(path.join(root, file), "utf8") : "";
        for (const address of Object.keys(DEV_PAGES)) {
          if (new RegExp(`^${address}(/|\\.html$)`).test(`/${file}`)) problems.push(`${file} is a page for development only`);
          else if (linkTo(address).test(text)) problems.push(`${file} links to ${address}/, a page for development only`);
        }
      }
      if (problems.length) throw new Error(`the build contains what only \`pnpm dev\` may show:\n  ${problems.join("\n  ")}`);
    },
  },
};
