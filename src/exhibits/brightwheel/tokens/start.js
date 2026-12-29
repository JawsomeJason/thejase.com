/* Starts the window. The parts stand in layers, and each imports only from the ones above it in this list:
 1. dom, project, fuzzy, signals
 2. language, values, state
 3. completion, chrome, view
 4. editing
 5. workspace, suggest, find
 6. typist, hover, showing
 7. quick
 8. menus
 9. keys
 10. hands
*/

import { code, details, finder, gutter, input, isPhone, playing, root, rows, sheet, sizer, suggest, win } from "./parts/dom.js";
import { atFirst, closed, doc, list, sections, setDoc, setOpen, setSideBar, side } from "./parts/state.js";
import { ROOM, docs, restore } from "./parts/project.js";
import { tell } from "./parts/signals.js";
import { drawChrome } from "./parts/chrome.js";
import { LH, P, lineOf, measure, render } from "./parts/view.js";
import { load } from "./parts/editing.js";
import { focusItem, put } from "./parts/suggest.js";
import { running, taken, wait } from "./parts/showing.js";
import "./parts/hands.js";

new MutationObserver(running).observe(root, { attributes: true, attributeFilter: ["class"] });
win.classList.add("live", "waiting");
sizer.style.translate = "";
input.readOnly = false;
load();
suggest.hidden = details.hidden = true;
drawChrome();
rows.textContent = "";
gutter.firstElementChild.textContent = "";
render();

function center() {
  code.scrollTop = Math.max(
    0,
    (lineOf(doc.b) - (isPhone() ? 4 : Math.floor(code.clientHeight / P / LH / 2) - 1)) * LH * P,
  );
}

const first = { side, sections: { ...sections }, closed: [...closed] };
root.story = {
  words: "Pick a color yourself",
  begin: "textarea",
  steps: [
    { name: "Type a color", type: "te", wait: 1900 },
    { name: "Press ↓", key: "ArrowDown", wait: 1700 },
    { name: "Press Enter", key: "Enter", wait: 2400 },
  ],
  reset() {
    tell("close");
    finder.hidden = sheet.hidden = true;
    restore();
    setOpen([...atFirst]);
    setDoc(docs[ROOM]);
    setSideBar(first.side);
    Object.assign(sections, first.sections);
    closed.clear();
    first.closed.forEach((folder) => closed.add(folder));
    wait();
    load();
    drawChrome();
    render();
    center();
    render();
  },
  quiet(on) {
    playing.quiet = on;
  },
};

new ResizeObserver(() => {
  measure();
  if (!taken) center();
  render(taken);
  render();
  if (list) {
    put();
    list.none || focusItem(list.i);
  }
}).observe(win);
document.fonts?.ready.then(() => render());
running();

