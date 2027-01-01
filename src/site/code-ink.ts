import type { ComponentProps } from "astro/types";
import type { Code } from "astro:components";

type Transformer = NonNullable<ComponentProps<typeof Code>["transformers"]>[number];

const SCREEN_VALUE_KEPT_ON_LINEN = 0.62;
const darker = (hex: string) => `#${hex.match(/../g)!.map((part) => Math.round(parseInt(part, 16) * SCREEN_VALUE_KEPT_ON_LINEN).toString(16).padStart(2, "0")).join("")}`;

export const codeInk: Transformer = {
  span(node) {
    node.properties.style = String(node.properties.style).replace(/(?<=color:(?:light-dark\()?)#([0-9a-f]{6})/i, (_, hex) => darker(hex));
  },
};
