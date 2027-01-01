import { defineConfig, sharpImageService } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { devPages } from "./scripts/dev-pages.mjs";
import { privatePage } from "./scripts/private-page.mjs";
import { smallThingFiles } from "./scripts/small-thing-files.mjs";
import { printedLogos } from "./scripts/printed-logos.mjs";

const UNLISTED = ["/contact/sent/", "/contact/not-sent/", "/resume-lcars"];

export default defineConfig({
  site: "https://thejase.com/",
  integrations: [
    sitemap({ filter: (page) => !UNLISTED.some((path) => new URL(page).pathname.startsWith(path)) }),
    privatePage,
    devPages,
    printedLogos,
  ],
  vite: {
    plugins: [smallThingFiles],
    build: { cssMinify: false },
    css: { postcss: { plugins: [{ postcssPlugin: "without-comments", Comment: (comment) => { comment.remove(); } }] } },
  },
  output: "static",
  devToolbar: { enabled: false },
  // sharp 0.35 made "iq" its default, which wrote photos up to twice the size: https://github.com/lovell/sharp/releases/tag/v0.35.0
  image: { service: sharpImageService({ avif: { tune: "ssim", effort: 6 } }) },
  build: { inlineStylesheets: "always" },
});
