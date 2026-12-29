import { mkdir, writeFile } from "node:fs/promises";

export const privatePage = {
  name: "private-page",
  hooks: {
    "astro:build:done": async ({ dir, logger }) => {
      const { PRIVATE_PAGE_PATH: address, PRIVATE_PAGE_HTML: html, VERCEL_ENV } = process.env;
      if (!address || !html) {
        if (VERCEL_ENV === "production") throw new Error("PRIVATE_PAGE_PATH or PRIVATE_PAGE_HTML is not set");
        return;
      }
      if (!/^\/[\w-]+\/$/.test(address)) throw new Error("PRIVATE_PAGE_PATH is one folder between two slashes, such as /name/");
      const folder = new URL(`.${address}`, dir);
      await mkdir(folder);
      await writeFile(new URL("index.html", folder), html);
      logger.info("wrote the private page");
    },
  },
};
