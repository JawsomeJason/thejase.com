import { defineConfig, sharpImageService } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://thejase.com/",
  integrations: [
    sitemap(),
  ],
  vite: {
    build: { cssMinify: false },
  },
  output: "static",
  devToolbar: { enabled: false },
  // sharp 0.35 made "iq" its default, which wrote photos up to twice the size: https://github.com/lovell/sharp/releases/tag/v0.35.0
  image: { service: sharpImageService({ avif: { tune: "ssim", effort: 6 } }) },
  build: { inlineStylesheets: "always" },
});
