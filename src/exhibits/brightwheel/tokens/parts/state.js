/* What the window shows now. Any layer above may read it. A new file, list or match comes in through a setter. */

import { ROOM, docs } from "./project.js";

export const setDoc = (next) => (doc = next);
export const setOpen = (next) => (open = next);
export const setSideBar = (next) => (side = next);
export const setList = (next) => (list = next);
export const setFound = (next) => (found = next);

export const typing = { byTab: false, pressed: false, composing: false, settling: false, wholeLine: "", chord: false };

export let found = [];

export let list = null;

export const atFirst = [ROOM, "src/styles/colors.js"];
export let open = [...atFirst];
export let doc = docs[ROOM];
export const closed = new Set([".vscode"]);
export let side = "files";
export const sections = { editors: false, tree: true, outline: false, timeline: false };
