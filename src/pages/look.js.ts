import panel from "../components/ControlPanel.astro?raw";
import code from "../scripts/look.js?raw";
import { PLAYABLE } from "../site/controls.ts";

const [, css] = panel.match(/<style is:global>([\s\S]*?)<\/style>/)!;

export const GET = () => new Response(`const PLAYABLE = ${JSON.stringify(PLAYABLE)};\nexport const PANEL_CSS = ${JSON.stringify(css)};\n${code}`, { headers: { "content-type": "text/javascript; charset=utf-8" } });
