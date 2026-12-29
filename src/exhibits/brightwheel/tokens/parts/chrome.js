/* Draws the tabs, breadcrumbs and side bar. */

import { $, dom, esc, icon, mac, px, win } from "./dom.js";
import { docs } from "./project.js";
import { symbols } from "./language.js";
import { closed, doc, open, sections, side } from "./state.js";

export const fileIcon = (name) =>
  icon(
    /\.jsx$/.test(name)
      ? "react"
      : /\.js$/.test(name)
        ? "js"
        : /^package/.test(name)
          ? "npm"
          : /json$/.test(name)
            ? "json"
            : "info",
    "file",
  );
const letter = (d) => (d.saved !== d.head ? "M" : "");

export function drawChrome() {
  const dirty = (d) => d.text !== d.saved;
  $(".tabs").innerHTML = open
    .map((path) => {
      const d = docs[path],
        on = d === doc;
      return `<div class="tab${on ? " on" : ""}${dirty(d) ? " dirty" : ""}${letter(d) ? " mod" : ""}"><button data-open="${esc(path)}" ${on ? 'aria-current="page"' : ""} title="~/web/${esc(path)}">${fileIcon(d.name)}<span>${esc(d.name)}</span></button><button class="x" data-close="${esc(path)}" aria-label="Close ${esc(d.name)}${dirty(d) ? ", not saved" : ""}" title="Close (${mac ? "⌘W" : "Ctrl+F4"})">${icon("close")}<b></b></button></div>`;
    })
    .join("");
  $(".title span").textContent = open.length ? `${doc.name} — web` : "web";
  $(".lights").classList.toggle(
    "dirty",
    open.some((p) => dirty(docs[p])),
  );
  win.classList.toggle("empty", !open.length);
  drawCrumbs();
  drawSide();
  for (const b of dom.querySelectorAll(".act [data-side]"))
    b.setAttribute("aria-pressed", String(b.dataset.side === side));
  const count = Object.values(docs).filter(letter).length;
  $(".act .badge").textContent = count || "";
  $('.act [data-side="git"]').ariaLabel = `Source Control${count ? `, changed files: ${count}` : ""}`;
}

export function drawCrumbs() {
  const inside = symbols(doc).find((s) => doc.b >= s.from && doc.b <= s.end);
  const parts = doc.path
    .split("/")
    .map(
      (name, k, all) => `<button data-crumb="${k}">${k === all.length - 1 ? fileIcon(name) : ""}${esc(name)}</button>`,
    );
  if (/\.jsx?$/.test(doc.path))
    parts.push(
      `<button data-crumb="symbol">${inside ? icon(inside.fn ? "method" : "constant") + esc(inside.name) : "…"}</button>`,
    );
  const html = parts.join(icon("right", "sep"));
  if ($(".crumbs").dataset.html !== html) {
    $(".crumbs").innerHTML = html;
    $(".crumbs").dataset.html = html;
  }
}

const head = (key, name) =>
  `<button class="head" data-section="${key}" aria-expanded="${sections[key]}">${icon("right")}<span>${name}</span></button>`;

export function drawSide() {
  win.dataset.view = side;
  const box = $(".side");
  if (!side || box.dataset.for !== side) {
    box.dataset.for = side;
    box.innerHTML = !side
      ? ""
      : {
          files: `<h2>Explorer</h2><div class="view"></div>`,
          search: `<h2>Search</h2><input class="field" data-find placeholder="Search" aria-label="Search" spellcheck="false" autocapitalize="off"><p class="count" role="status"></p><div class="view"></div>`,
          git: `<h2>Source Control</h2><textarea class="field" data-commit rows="1" placeholder="Message (${mac ? "⌘" : "Ctrl+"}Enter to commit on 'room-card')" aria-label="Commit message"></textarea><div class="view"></div>`,
          run: `<h2>Run</h2><div class="view"><div class="pad"><button class="blue" data-run>Run and Debug</button><p>To customize Run and Debug create a launch.json file.</p></div></div>`,
          extensions: `<h2>Extensions</h2><input class="field" data-ext placeholder="Search Extensions in Marketplace" aria-label="Search Extensions in Marketplace" spellcheck="false" autocapitalize="off"><div class="view"></div>`,
        }[side];
  }
  const view = box.querySelector(".view");
  if (side === "files") {
    const had = dom.activeElement?.closest?.(".view") && dom.activeElement.dataset.key;
    const row = (depth, attrs, inner, cls = "") =>
      `<div class="row ${cls}" role="treeitem" tabindex="-1" aria-level="${depth + 1}" style="padding-left:${px(depth * 8 + 8)}" ${attrs}>${inner}</div>`;
    let tree = "";
    const seen = new Set();
    const paths = Object.keys(docs).sort((a, b) => {
      const [x, y] = [a.split("/"), b.split("/")];
      for (let k = 0; ; k++)
        if (x[k] !== y[k]) return (k < y.length - 1) - (k < x.length - 1) || x[k].localeCompare(y[k]);
    });
    for (const path of paths) {
      const parts = path.split("/"),
        d = docs[path];
      let hidden = false;
      for (let k = 1; k < parts.length; k++) {
        const folder = parts.slice(0, k).join("/");
        if (!hidden && !seen.has(folder)) {
          seen.add(folder);
          const mod = Object.values(docs).some((o) => letter(o) && o.path.startsWith(folder + "/"));
          tree += row(
            k - 1,
            `data-folder="${folder}" data-key="${folder}" aria-expanded="${!closed.has(folder)}"`,
            `${icon("right", "twist")}<span>${esc(parts[k - 1])}</span>${mod ? "<em>●</em>" : ""}`,
            mod ? "mod" : "",
          );
        }
        hidden ||= closed.has(folder);
      }
      if (!hidden)
        tree += row(
          parts.length - 1,
          `data-open="${esc(path)}" data-key="${esc(path)}" aria-selected="${d === doc}"`,
          `<b class="twist"></b>${fileIcon(d.name)}<span>${esc(d.name)}</span>${letter(d) ? "<em>M</em>" : ""}`,
          letter(d) ? "mod" : "",
        );
    }
    const flat = (d) =>
      `<button class="row" data-open="${esc(d.path)}">${fileIcon(d.name)}<span>${esc(d.name)}</span></button>`;
    view.innerHTML = `${head("editors", "Open Editors")}${sections.editors ? `<div>${open.map((p) => flat(docs[p])).join("")}</div>` : ""}
      ${head("tree", "web")}<div class="tree" role="tree" aria-label="Files" ${sections.tree ? "" : "hidden"}>${tree}</div>
      ${head("outline", "Outline")}${
        sections.outline
          ? `<div>${
              symbols(doc)
                .map(
                  (s) =>
                    `<button class="row" data-goto="${s.at}">${icon(s.fn ? "method" : "constant")}<span>${esc(s.name)}</span></button>`,
                )
                .join("") || `<p class="pad">No symbols found in document '${esc(doc.name)}'</p>`
            }</div>`
          : ""
      }
      ${head("timeline", "Timeline")}${sections.timeline ? `<div>${letter(doc) ? `<div class="row">${icon("dot")}<span>Uncommitted Changes</span></div>` : ""}<div class="row">${icon("dot")}<span>Set up the web app</span></div></div>` : ""}`;
    const back = (had && view.querySelector(`[data-key="${CSS.escape(had)}"]`)) || null;
    (back ?? view.querySelector('[aria-selected="true"]') ?? view.querySelector("[role=treeitem]"))?.setAttribute(
      "tabindex",
      "0",
    );
    back?.focus({ preventScroll: true });
  } else if (side === "git") {
    const list = Object.values(docs).filter(letter);
    view.innerHTML = list.length
      ? `<div class="head">${icon("down")}<span>Changes</span><b class="badge">${list.length}</b></div>${list.map((d) => `<button class="row mod" data-open="${esc(d.path)}">${fileIcon(d.name)}<span>${esc(d.name)} <small>${esc(d.path.split("/").slice(0, -1).join("/"))}</small></span><em>M</em></button>`).join("")}`
      : "";
  } else if (side === "search") find();
  else if (side === "extensions") {
    const q = box.querySelector("input").value.trim().toLowerCase();
    const mine = [
      ["Design Tokens", "Colors and type from styles/ in the suggestions", "brightwheel", "#4a58b0"],
      ["ESLint", "Integrates ESLint into VS Code.", "ESLint", "#4b32c3"],
      ["vscode-styled-components", "Syntax highlighting for styled-components", "styled-components", "#b0793c"],
    ].filter((e) => e.join(" ").toLowerCase().includes(q));
    view.innerHTML = `<div class="head">${icon("down")}<span>Installed</span><b class="badge">${mine.length}</b></div>${mine.map(([name, about, by, c]) => `<div class="ext"><i style="background:${c}">${esc(name[0].toUpperCase())}</i><div><strong>${esc(name)}</strong><span>${esc(about)}</span><small>${esc(by)}</small></div></div>`).join("") || `<p class="pad">No extensions found.</p>`}`;
  }
}

export function find() {
  const q = $("[data-find]").value,
    view = $(".side .view"),
    count = $(".count");
  if (!q) {
    view.innerHTML = count.textContent = "";
    return;
  }
  let total = 0,
    files = 0,
    html = "";
  for (const d of Object.values(docs)) {
    const low = d.text.toLowerCase(),
      hits = [];
    for (let k = low.indexOf(q.toLowerCase()); k >= 0; k = low.indexOf(q.toLowerCase(), k + q.length)) hits.push(k);
    if (!hits.length) continue;
    files++;
    total += hits.length;
    if (total < 400)
      html +=
        `<div class="row">${icon("down")}${fileIcon(d.name)}<span>${esc(d.name)}</span><b class="badge">${hits.length}</b></div>` +
        hits
          .map((k) => {
            const from = d.text.lastIndexOf("\n", k - 1) + 1,
              end = d.text.indexOf("\n", k),
              lead = d.text.slice(from, k).trimStart();
            return `<button class="row hit" data-open="${esc(d.path)}" data-goto="${k}" data-len="${q.length}"><span>${esc(lead.length > 20 ? "…" + lead.slice(-16) : lead)}<mark>${esc(d.text.slice(k, k + q.length))}</mark>${esc(d.text.slice(k + q.length, end < 0 ? undefined : Math.max(end, k + q.length)))}</span></button>`;
          })
          .join("");
  }
  count.textContent = total
    ? `${total} result${total > 1 ? "s" : ""} in ${files} file${files > 1 ? "s" : ""}`
    : "No results found. Review your settings for configured exclusions and check your gitignore files";
  view.innerHTML = html;
}
