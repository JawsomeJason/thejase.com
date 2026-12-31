import type { APIRoute } from "astro";
import { designTokens, readFiles } from "../../../scripts/design-tokens.mjs";

export const ADDRESS = "/design-system/tokens.json";

export const GET: APIRoute = () => new Response(`${JSON.stringify(designTokens(readFiles(process.cwd())), null, 2)}\n`, { headers: { "content-type": "application/json" } });
