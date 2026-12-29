import ArrowLeft from "@lucide/astro/icons/arrow-left";
import ArrowRight from "@lucide/astro/icons/arrow-right";
import Copy from "@lucide/astro/icons/copy";
import Download from "@lucide/astro/icons/download";
import ExternalLink from "@lucide/astro/icons/external-link";
import MousePointer from "@lucide/astro/icons/mouse-pointer-2";
import Pause from "@lucide/astro/icons/pause";
import Play from "@lucide/astro/icons/play";
import Again from "@lucide/astro/icons/rotate-ccw";
import X from "@lucide/astro/icons/x";

const DRAWN: Record<string, typeof X> = { "arrow-left": ArrowLeft, "arrow-right": ArrowRight, copy: Copy, download: Download, "external-link": ExternalLink, "mouse-pointer-2": MousePointer, pause: Pause, play: Play, "rotate-ccw": Again, x: X };

const sources = import.meta.glob<string>(["../{components,pages}/**/*.astro", "!../{components,pages}/design-system/**"], { query: "?raw", import: "default", eager: true });
const uses = Object.entries(sources).flatMap(([file, text]) => [...text.matchAll(/^import .*@lucide\/astro\/icons\/([\w-]+)"/gm)].map(([, name = ""]) => ({ name, file: file.replace("../", "").split("/").at(-1)!.replace(".astro", "").replace("[thing]", "Labs") })));

export const ICONS = [...new Set(uses.map(({ name }) => name))].toSorted().map((name) => {
  const Icon = DRAWN[name];
  if (!Icon) throw new Error(`src/design-system/icons.ts does not draw ${name}. Import it there and write its use in words.json.`);
  return { name, Icon, files: [...new Set(uses.filter((use) => use.name === name).map(({ file }) => file))] };
});
