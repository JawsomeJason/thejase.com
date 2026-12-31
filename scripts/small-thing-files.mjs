import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { putIn } from "../src/small-things/shared/put-in.js";

const CODE = path.join(import.meta.dirname, "../src/small-things/code");
const SHARED = path.join(CODE, "../shared");
const MATERIALS = path.join(CODE, "../../scripts/materials");
const BLOCK = { css: /<style>\n([\s\S]*?)<\/style>/, js: /<script type="module">\n([\s\S]*?)<\/script>/ };
const CSS_COMMENT = /\s*\/\*[\s\S]*?\*\//g;

export const smallThingFiles = {
  name: "small-thing-files",
  resolveId: (id) => (id.startsWith("small-thing:") ? `\0${id}` : undefined),
  load(id) {
    const [, slug, kind] = id.match(/^\0small-thing:([\w-]+)\.(css|js)$/) ?? [];
    if (!slug) return;
    const file = path.join(CODE, `${slug}.html`);
    this.addWatchFile(file);
    const text = putIn(readFileSync(file, "utf8"), (part) => {
      if (part.endsWith(".css")) return "";   // the page of the table has the materials already
      const from = [SHARED, MATERIALS].map((folder) => path.join(folder, part)).find(existsSync);
      this.addWatchFile(from);
      return readFileSync(from, "utf8").replace(/^export /gm, "");
    });
    const code = text.match(BLOCK[kind])?.[1];
    if (!code) throw new Error(`${file} has no block for ${kind}`);
    return kind === "css" ? `@layer components {\n${code.replace(CSS_COMMENT, "")}}` : code;
  },
};
