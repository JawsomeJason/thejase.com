import { readFileSync } from "node:fs";
import type { APIRoute } from "astro";

export const ADDRESS = "/design-system/DESIGN.md";

export const GET: APIRoute = () => new Response(readFileSync("DESIGN.md"), { headers: { "content-type": "text/markdown; charset=utf-8" } });
