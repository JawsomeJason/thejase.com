/* The card over a name, and the way to where it is defined. */

import { code, esc, hover, px, rows, win } from "./dom.js";
import { docs } from "./project.js";
import { on } from "./signals.js";
import { langOf } from "./language.js";
import { doc, list } from "./state.js";
import { GROUPS, valuesInStyles } from "./values.js";
import { LH, P, focused, lineOf, read, wordAt, xOf } from "./view.js";
import { select } from "./editing.js";
import { show } from "./workspace.js";

export const pointer = { timer: 0, at: -1 };

export function hideHover() {
  clearTimeout(pointer.timer);
  pointer.at = -1;
  hover.hidden = true;
}

function about(offset) {
  if (langOf(doc.path) !== "js") return null;
  const [a, b, word] = wordAt(offset),
    n = lineOf(offset);
  const kind = read().lines[n]?.find(([, s, e]) => s <= a && e >= b)?.[0];
  if (!/^[rfvy]$/.test(kind ?? "")) return null;
  const t = (c, s) => `<span class="${c}">${esc(s)}</span>`;
  const group = doc.text.slice(0, a).match(/(\w+)\.$/)?.[1],
    known = GROUPS.includes(group) && valuesInStyles(group).find((o) => o.name === word);
  const inFile =
    doc.path.startsWith("src/styles/") &&
    doc.text[b] === ":" &&
    GROUPS.flatMap(valuesInStyles).find((o) => o.name === word && o.file === doc.path);
  const value = known || inFile;
  if (value) return { a, b, code: `(property) ${t("v", value.name)}: ${t("y", value.type)}`, doc: value.doc };
  if (GROUPS.includes(word))
    return {
      a,
      b,
      code: `${doc.path.startsWith("src/styles/") ? "" : "(alias) "}${t("k", "const")} ${t("r", word)}: {\n${valuesInStyles(
        word,
      )
        .map((o) => `    ${t("v", o.name)}: ${t("y", o.type)};`)
        .join("\n")}\n}${doc.path.startsWith("src/styles/") ? "" : `\n${t("c", "import")} ${word}`}`,
    };
  const made = doc.text.match(new RegExp(`const ${word} = styled\\.(\\w+)`));
  if (made)
    return {
      a,
      b,
      code: `${t("k", "const")} ${t("r", word)}: ${t("y", "StyledComponent")}&lt;${t("s", `"${made[1]}"`)}, ${t("y", "any")}, {}, ${t("y", "never")}&gt;`,
    };
  const fn = Object.values(docs)
    .map((d) => d.text.match(new RegExp(`function ${word}\\(\\{([^}]*)\\}\\)`)))
    .find(Boolean);
  if (fn)
    return {
      a,
      b,
      code: `${t("k", "function")} ${t("f", word)}({${esc(fn[1])}}: {\n${fn[1]
        .split(",")
        .map((s) => `    ${t("v", s.trim())}: ${t("y", "any")};`)
        .join("\n")}\n}): ${t("y", "JSX")}.${t("y", "Element")}`,
    };
  return null;
}

export function showHover(offset) {
  const it = about(offset);
  if (!it || (list && focused())) return hideHover();
  if (pointer.at === it.a && !hover.hidden) return;
  pointer.at = it.a;
  hover.innerHTML = `<pre>${it.code}</pre>${it.doc ? `<p>${esc(it.doc)}</p>` : ""}`;
  hover.hidden = false;
  const base = win.getBoundingClientRect(),
    W = base.width / P,
    y = (code.getBoundingClientRect().top - base.top - code.scrollTop) / P + lineOf(it.a) * LH;
  const x = (rows.getBoundingClientRect().left - base.left) / P + xOf(it.a),
    wide = hover.offsetWidth / P,
    tall = hover.offsetHeight / P;
  Object.assign(hover.style, {
    left: px(Math.max(0, Math.min(x, W - wide - 8))),
    top: px(y - tall >= 0 ? y - tall : y + LH),
  });
}

export function goToDefinition() {
  const [a, , word] = wordAt(doc.b),
    group = doc.text.slice(0, a).match(/(\w+)\.$/)?.[1];
  const target = GROUPS.includes(group) ? valuesInStyles(group).find((o) => o.name === word) : null;
  if (target) return show(target.file, docs[target.file].text.search(new RegExp(`\\b${word}\\s*:`)));
  if (GROUPS.includes(word)) {
    const file = word === "colors" ? "src/styles/colors.js" : "src/styles/typography.js";
    return show(file, docs[file].text.indexOf(`const ${word}`) + 6);
  }
  const local = doc.text.search(new RegExp(`(?<=(?:const|function) )${word}\\b`));
  if (word && local >= 0) return select(local);
  const other = Object.values(docs).find((d) => d.text.includes(`function ${word}(`));
  if (word && other) show(other.path, other.text.indexOf(`function ${word}(`) + 9);
}

on("close", hideHover);
on("changed", hideHover);
on("moved", hideHover);
