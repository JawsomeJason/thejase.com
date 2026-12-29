import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const text = z.string().trim().min(1);
const pair = z.object({ name: text, says: text }).strict();
const designSystem = defineCollection({
  loader: glob({ base: "./src/content/design-system", pattern: "*.yaml" }),
  schema: z
    .object({
      title: text,
      says: text,
      use: z.array(text).default([]),
      avoid: z.array(text).default([]),
      variants: z.object({ prop: text, values: z.array(z.object({ value: text, says: text }).strict()).min(2) }).strict().optional(),
      needs: z.array(text).default([]),
      parts: z.array(pair).min(1),
      states: z.union([z.array(text), z.array(pair.extend({ file: text.optional(), height: text.optional(), mode: z.enum(["scrolled", "sent", "not-sent"]).optional() }))]).default([]),
      examples: z.array(z.object({ file: text, title: text, says: text, height: text.optional() }).strict()).default([]),
      narrow: text.optional(),
      long: text.optional(),
      noScript: text.optional(),
      keyboard: z.array(z.object({ keys: text, does: text }).strict()).default([]),
      names: z.array(text).default([]),
      places: z.array(z.object({ says: text, href: text }).strict()).min(1),
      frame: z.object({ height: text, fits: z.boolean().default(false), note: text.optional(), pages: z.record(z.string(), text).default({}) }).strict().optional(),
    })
    .strict(),
});

export const collections = {
  designSystem,
};
