/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

/** From scripts/when-shown.js, which stands in every head. */
declare function whenShown(start: () => void): void;
declare function afterMove(start: (value?: unknown) => void): void;

declare module "small-thing:*";
