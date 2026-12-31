// Synchronous only: timers never fire when JavaScript is off.
export function install() {
  if (window.__audit) return;

  const NATIVE = "a[href], area[href], button, input:not([type=hidden]), select, textarea, details > summary:first-of-type";
  const WIDGET = ["button", "checkbox", "combobox", "link", "menuitem", "menuitemcheckbox", "menuitemradio", "option", "radio",
    "slider", "spinbutton", "switch", "tab", "textbox", "searchbox"].map((r) => `[role=${r}]`).join(", ");
  const FOCUSABLE = `${NATIVE}, iframe, audio[controls], video[controls], [contenteditable=""], [contenteditable=true], [tabindex]`;
  const MOVES = /^(transform|translate|scale|rotate|offset|top|left|right|bottom|inset|margin|width|height|backgroundPosition|objectPosition)/;

  const elements = (root = document) =>
    [...root.querySelectorAll("*")].flatMap((el) => (el.shadowRoot ? [el, ...elements(el.shadowRoot)] : [el]));
  const parentOf = (el) => el.assignedSlot ?? el.parentElement ?? el.getRootNode().host ?? null;
  const lineage = (el) => {
    const chain = [];
    for (let e = el; e; e = parentOf(e)) chain.push(e);
    return chain;
  };
  const isControl = (el) => el.matches(NATIVE) || el.matches(WIDGET);
  const squash = (s) => s.replace(/\s+/g, " ").trim();

  function pathOf(el) {
    if (!el) return "(removed element)";
    if (el.nodeType !== 1) return pathOf(el.parentElement);
    const root = el.getRootNode();
    let path = "";
    for (let e = el; e; e = e.parentElement) {
      const name = e.localName;
      const classes = [...e.classList].slice(0, 2).map((c) => `.${CSS.escape(c)}`).join("");
      const twins = e.parentElement ? [...e.parentElement.children].filter((c) => c.matches(name + classes)) : [e];
      const part = e.id ? `#${CSS.escape(e.id)}` : name + classes + (twins.length > 1 ? `:nth-child(${[...e.parentElement.children].indexOf(e) + 1})` : "");
      path = path ? `${part} > ${path}` : part;
      if (root.querySelectorAll?.(path).length === 1) break;
    }
    return path;
  }

  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const opacityOf = (el) => lineage(el).reduce((o, e) => o * Number(getComputedStyle(e).opacity), 1);
  const clippedAway = (clipPath) => {
    const sides = clipPath.match(/^inset\(([^)]*?)(?: round .*)?\)/)?.[1].trim().split(/\s+/);
    if (!sides) return false;
    const [top, right = top, bottom = top, left = right] = sides.map((v) => (v.endsWith("%") ? parseFloat(v) : 0));
    return top + bottom >= 100 || left + right >= 100;
  };
  const screenReaderOnly = (el) =>
    lineage(el).some((e) => {
      const s = getComputedStyle(e);
      if (clippedAway(s.clipPath) || (s.clip !== "auto" && s.position === "absolute")) return true;
      const r = e.getBoundingClientRect();
      return s.overflowX !== "visible" && s.overflowY !== "visible" && (r.width <= 2 || r.height <= 2);
    });

  const everyTextNode = () =>
    elements().filter((el) => !/^(script|style|noscript|template|title|option)$/.test(el.localName) && !el.closest("head"))
      .flatMap((el) => [...el.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).map((node) => ({ el, node })));
  const isShown = ({ el }) => !(el.localName === "details" && !el.open) && visible(el) && opacityOf(el) > 0.1 && !screenReaderOnly(el);
  const textNodes = () => everyTextNode().filter(isShown);
  const rectsOf = (node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return [...range.getClientRects()].filter((r) => r.width && r.height);
  };
  const blockOf = (el) => lineage(el).find((e) => !/^(inline|contents|ruby)/.test(getComputedStyle(e).display)) ?? el;

  function readBlocks() {
    const main = document.querySelector("main, [role=main]") ?? document.body;
    const prose = new Map();
    const labels = new Map();
    for (const { el, node } of textNodes()) {
      const block = blockOf(el);
      const r = block.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
      const control = lineage(el).some(isControl);
      const blocks = control ? labels : prose;
      const seen = blocks.get(block) ?? {
        text: "", path: pathOf(block), main: main.contains(block),
        heading: Boolean(block.closest("h1, h2, h3, h4, h5, h6")), control,
      };
      seen.text += node.data;
      blocks.set(block, seen);
    }
    return [...prose.values(), ...labels.values()].map((b) => ({ ...b, text: squash(b.text), key: b.text.replace(/\s+/g, "") }));
  }

  function openDetails() {
    for (const d of elements().filter((el) => el.localName === "details")) {
      d.removeAttribute("name");
      d.open = true;
    }
  }

  function deadControls() {
    const found = [];
    for (const el of elements().filter((e) => visible(e) && !screenReaderOnly(e))) {
      const label = squash(el.getAttribute("aria-label") || el.innerText || el.value || "") || pathOf(el);
      const add = (certain) => found.push({ path: pathOf(el), label, certain });
      const invokes = () => {
        const command = el.getAttribute("command") ?? "";
        return document.getElementById(el.getAttribute("popovertarget") ?? "") ||
          (document.getElementById(el.getAttribute("commandfor") ?? "") && command && !command.startsWith("--"));
      };
      if (el.matches("button, input:is([type=button], [type=submit], [type=reset], [type=image])")) {
        if (el.closest("select") || invokes() || (el.type !== "button" && el.form && !el.disabled)) continue;
        add(true);
      } else if (el.matches("a")) {
        const href = el.getAttribute("href");
        if (href === null || href === "#" ? el.matches(WIDGET) : /^javascript:/i.test(href)) add(true);
        else if (href === "#") add(false);
      } else if (el.matches("input, select, textarea")) {
        if (!el.form) add(false);
      } else if (el.matches(WIDGET) && !el.matches("summary, option")) add(true);
    }
    return found;
  }

  function overflow() {
    const root = document.documentElement;
    const limit = root.clientWidth;
    const clipsX = (e) => getComputedStyle(e).overflowX !== "visible";
    const locked = [root, document.body].some((e) => /hidden|clip/.test(getComputedStyle(e).overflowX));
    const wide = locked ? 0 : Math.max(0, document.scrollingElement.scrollWidth - limit);
    const culprits = !wide ? [] : elements(document.body).filter((el) =>
      visible(el) && el.getBoundingClientRect().right + scrollX > limit + 1 &&
      !lineage(el).slice(1).some((e) => e !== document.body && e !== root && clipsX(e)));
    const deepest = culprits.filter((el) => !culprits.some((c) => c !== el && el.contains(c)));
    return { wide, culprits: deepest.slice(0, 5).map(pathOf) };
  }

  function clippedText() {
    const found = new Map();
    /* A listing has thousands of words in the same few boxes, so each box is asked once. */
    const facts = new Map();
    const factsOf = (e) => {
      if (!facts.has(e)) {
        const s = getComputedStyle(e), isRoot = e === document.documentElement || e === document.body;
        facts.set(e, {
          isRoot,
          box: isRoot ? { left: 0, right: document.documentElement.clientWidth, top: -Infinity, bottom: Infinity } : e.getBoundingClientRect(),
          s: { overflowX: s.overflowX, overflowY: s.overflowY, textOverflow: s.textOverflow, webkitLineClamp: s.webkitLineClamp, position: s.position },
        });
      }
      return facts.get(e);
    };
    for (const { el, node } of everyTextNode()) {
      const slackY = parseFloat(getComputedStyle(el).fontSize) * 0.25;
      const rects = rectsOf(node);
      if (!rects.length) continue;
      const text = {
        left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)),
        top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom)),
      };
      let fixed = false, scrollsX = false, scrollsY = false;
      for (const e of lineage(el)) {
        const { s, box, isRoot } = factsOf(e);
        scrollsX ||= /auto|scroll/.test(s.overflowX);
        scrollsY ||= /auto|scroll/.test(s.overflowY);
        const escapes = fixed && !isRoot;
        const hidesX = !escapes && !scrollsX && /hidden|clip/.test(s.overflowX);
        const hidesY = !escapes && !scrollsY && !isRoot && /hidden|clip/.test(s.overflowY);
        const cutX = hidesX && (text.right > box.right + 2 || text.left < box.left - 2);
        const cutY = hidesY && (text.bottom > box.bottom + slackY || text.top < box.top - slackY);
        const gone = (hidesX && (text.left >= box.right || text.right <= box.left)) || (hidesY && (text.top >= box.bottom || text.bottom <= box.top));
        if (cutX || cutY) {
          if (!isShown({ el })) break;   // asked last, because it walks through all boxes around the text, and few texts are cut
          const meant = gone || s.textOverflow === "ellipsis" || s.webkitLineClamp !== "none" || Boolean(el.closest("[aria-hidden=true]"));
          if (!(gone && isRoot)) found.set(el, { path: pathOf(el), text: squash(node.data).slice(0, 60), certain: !meant, inExhibit: el.getRootNode() !== document });
          break;
        }
        fixed ||= s.position === "fixed";
      }
    }
    return [...found.values()];
  }

  function reachableSize(el) {
    el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    const r = [...el.getClientRects()].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const labels = [...(el.labels ?? [])];
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const hits = (x, y) => {
      const at = el.getRootNode().elementFromPoint(x, y);
      return at && (el.contains(at) || labels.some((l) => l.contains(at)));
    };
    if (!hits(cx, cy)) return { width: 0, height: 0 };
    const step = 0.5;
    const reach = (dx, dy) => {
      let n = 0;
      while (n < 24 && hits(cx + dx * (n + step), cy + dy * (n + step))) n += step;
      return n;
    };
    const span = (probed, size) => (probed >= 48 || (size > probed && size - probed <= 2 * step) ? Math.max(size, probed) : probed);
    return { width: span(reach(-1, 0) + reach(1, 0), r.width), height: span(reach(0, -1) + reach(0, 1), r.height) };
  }

  function hitAreas(axeSelectors) {
    const flagged = new Map();
    const unmatched = [];
    for (const s of axeSelectors) {
      let el = null;
      try { el = document.querySelector(s); } catch {}
      if (el) flagged.set(el, s);
      else unmatched.push(s);
    }
    const found = [];
    for (const el of elements().filter((e) => isControl(e) && visible(e) && !screenReaderOnly(e))) {
      const inSentence = getComputedStyle(el).display === "inline" &&
        squash(blockOf(el).textContent).length > squash(el.textContent).length;
      const crowded = flagged.has(el);
      if (inSentence && !crowded) continue;
      const { width, height } = reachableSize(el);
      const small = width < 24 || height < 24;
      if (small || crowded) found.push({ path: pathOf(el), width: Math.round(width * 10) / 10, height: Math.round(height * 10) / 10, small, crowded });
      flagged.delete(el);
    }
    scrollTo({ top: 0, behavior: "instant" });
    return { found, unmatched: [...unmatched, ...flagged.values()] };
  }

  let controlList = [];
  function controls() {
    controlList = elements().filter((el) => isControl(el) && visible(el) && el.type !== "radio" && !el.closest("[aria-hidden=true], [inert]"));
    return controlList.map((el) => ({ path: pathOf(el), href: el.href ? String(el.href) : null }));
  }

  let stops = [];
  const active = () => {
    let el = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    return el && el !== document.body && el !== document.documentElement ? el : null;
  };
  const settle = () => document.getAnimations().forEach((a) => a instanceof CSSTransition && a.finish());
  const inView = (r) => {
    const left = Math.max(0, r.left), top = Math.max(0, r.top);
    return { x: left, y: top, width: Math.min(innerWidth, r.right) - left, height: Math.min(innerHeight, r.bottom) - top };
  };

  function startWalk() {
    stops = [];
    document.documentElement.style.scrollBehavior = "auto";
    active()?.blur();
    scrollTo({ top: 0, behavior: "instant" });
  }

  function stop() {
    const el = active();
    if (!el) return null;
    settle();
    const again = stops.indexOf(el);
    if (again >= 0) {
      const inner = el.matches("iframe, audio, video, input:is([type=date], [type=time], [type=month], [type=week], [type=datetime-local])");
      return { index: again, inner };
    }
    stops.push(el);
    const r = el.getBoundingClientRect();
    const seen = inView(r);
    const label = el.closest("label") ?? el.labels?.[0];
    const points = [[0.5, 0.5], [0.1, 0.2], [0.9, 0.2], [0.1, 0.8], [0.9, 0.8]];
    const covered = seen.width > 0 && seen.height > 0 && !points.some(([x, y]) => {
      const at = el.getRootNode().elementFromPoint(seen.x + seen.width * x, seen.y + seen.height * y);
      return at && (el.contains(at) || at.contains(el) || label?.contains(at));
    });
    return {
      index: stops.length - 1, path: pathOf(el), control: isControl(el), covered,
      offScreen: seen.width <= 0 || seen.height <= 0,
      box: { left: r.left + scrollX, right: r.right + scrollX, top: r.top + scrollY, bottom: r.bottom + scrollY },
    };
  }

  function unreached() {
    const groups = new Set(stops.filter((el) => el.type === "radio").map((el) => el.name));
    return elements().filter((el) =>
      el.matches(FOCUSABLE) && el.tabIndex >= 0 && !el.disabled && !el.matches(":disabled") && !el.closest("[inert]") &&
      visible(el) && !(el.type === "radio" && groups.has(el.name)) && !stops.includes(el)).map(pathOf);
  }

  function ringBox(el) {
    const { position, outlineStyle } = getComputedStyle(el, "::after");
    return (position === "absolute" && outlineStyle !== "none" ? el.offsetParent : el).getBoundingClientRect();
  }

  function focusStop(index) {
    const el = stops[index];
    el.focus({ focusVisible: true });
    if (active() !== el) return null;
    settle();
    const own = ringBox(el);
    const boxes = [own, ...Array.from(el.labels ?? [], (label) => label.getBoundingClientRect())];
    const pad = 8;
    const clip = inView({
      left: Math.min(...boxes.map((b) => b.left)) - pad, right: Math.max(...boxes.map((b) => b.right)) + pad,
      top: Math.min(...boxes.map((b) => b.top)) - pad, bottom: Math.max(...boxes.map((b) => b.bottom)) + pad,
    });
    const edge = el.type === "range" ? 2 * own.height : own.width + own.height;
    return clip.width > 0 && clip.height > 0 ? { clip, edge } : null;
  }
  const blurStop = () => { active()?.blur(); settle(); };

  function animations() {
    const roots = [document, ...elements().map((el) => el.shadowRoot).filter(Boolean)];
    return roots.flatMap((r) => r.getAnimations()).filter((a) => a.playState === "running").map((a) => {
      const properties = [...new Set((a.effect?.getKeyframes?.() ?? []).flatMap(Object.keys))]
        .filter((k) => !["offset", "computedOffset", "easing", "composite"].includes(k));
      const end = a.effect?.getComputedTiming().endTime;
      const scroll = !(a.timeline instanceof DocumentTimeline);
      return {
        path: pathOf(a.effect?.target) + (a.effect?.pseudoElement ?? ""), name: a.animationName || a.transitionProperty || a.id || "script animation",
        properties, moves: properties.some((p) => MOVES.test(p)), scroll, long: !scroll && !(end <= 5000),
      };
    });
  }

  const forced = (selector) => getComputedStyle(document.querySelector(selector) ?? document.body).forcedColorAdjust === "auto";

  function findText(selector) {
    const el = document.querySelector(selector);
    if (!el) return null;
    el.scrollIntoView({ block: "center", behavior: "instant" });
    const style = getComputedStyle(el);
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    canvas.fillStyle = style.webkitTextFillColor;
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b, alpha] = canvas.getImageData(0, 0, 1, 1).data;
    const size = parseFloat(style.fontSize);
    return {
      rgb: [r, g, b], solid: alpha === 255 && opacityOf(el) === 1, shadow: style.textShadow !== "none",
      need: size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5,
      rects: [...el.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).flatMap(rectsOf).map(inView).filter((q) => q.width > 0 && q.height > 0),
    };
  }
  function hideText(selector) {
    const el = document.querySelector(selector);
    el.dataset.auditStyle = el.getAttribute("style") ?? "";
    for (const [k, v] of [["-webkit-text-fill-color", "transparent"], ["text-shadow", "none"], ["transition", "none"]])
      el.style.setProperty(k, v, "important");
  }
  function restoreText(selector) {
    const el = document.querySelector(selector);
    if (el.dataset.auditStyle) el.setAttribute("style", el.dataset.auditStyle);
    else el.removeAttribute("style");
    delete el.dataset.auditStyle;
  }

  window.__audit = {
    pathOf, readBlocks, openDetails, deadControls, overflow, clippedText, hitAreas, controls, forced,
    get lists() { return { controls: controlList, stops }; },
    active, startWalk, stop, unreached, focusStop, blurStop, animations, findText, hideText, restoreText,
    elements, lineage, isControl, visible, opacityOf, screenReaderOnly, rectsOf, squash,
  };
}
