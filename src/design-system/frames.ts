import type { AstroComponentFactory } from "astro/runtime/server/index.js";

const framedExamples = import.meta.glob<{ default: AstroComponentFactory }>("./examples/{breadcrumb,contact-form,footer,masthead,pager,site-controls}/*.astro", { eager: true });

export const FRAMES = Object.entries(framedExamples).map(([file, { default: Example }]) => {
  const [part = "", example = ""] = file.replace(/^\.\/examples\/|\.astro$/g, "").split("/");
  return { part, example, Example };
});
