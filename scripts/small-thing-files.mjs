import { readFileSync } from "node:fs";
import path from "node:path";

const CODE = path.join(import.meta.dirname, "../src/small-things/code");
const BLOCK = { css: /<style>\n([\s\S]*?)<\/style>/, js: /<script type="module">\n([\s\S]*?)<\/script>/ };

export const smallThingFiles = {
  name: "small-thing-files",
  resolveId: (id) => (id.startsWith("small-thing:") ? `\0${id}` : undefined),
  load(id) {
    const [, slug, kind] = id.match(/^\0small-thing:([\w-]+)\.(css|js)$/) ?? [];
    if (!slug) return;
    const file = path.join(CODE, `${slug}.html`);
    this.addWatchFile(file);
    const code = readFileSync(file, "utf8").match(BLOCK[kind])?.[1];
    if (!code) throw new Error(`${file} has no block for ${kind}`);
    return kind === "css" ? `@layer components {\n${code}}` : code;
  },
};
