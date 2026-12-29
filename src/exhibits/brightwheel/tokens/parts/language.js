/* Splits a file into colored tokens. */

import { docs } from "./project.js";

export const CONTROL =
  /^(import|export|from|return|default|if|else|for|while|do|await|throw|try|catch|finally|switch|case|break|continue|as)$/;
export const WORDS =
  /^(const|let|var|function|class|extends|typeof|instanceof|new|in|of|null|undefined|true|false|this|async|void|delete|super|static|get|set)$/;
export const langOf = (path) => docs[path].lang ?? (/\.jsx?$/.test(path) ? "js" : /\.json$/.test(path) ? "json" : "md");
export const LANGUAGE = { ".jsx": "JavaScript React", ".js": "JavaScript", ".json": "JSON", ".md": "Markdown" };

export function lex(source, lang) {
  const out = [];
  let i = 0;
  if (lang !== "js") {
    const rule =
      lang === "json"
        ? /("(?:[^"\\\n]|\\.)*"?)(?=\s*:)|("(?:[^"\\\n]|\\.)*"?)|(-?\d[\d.]*)|\b(true|false|null)\b/g
        : lang === "md"
          ? /^(#.*)|(`[^`\n]*`)/gm
          : /(?!)/g;
    for (const m of source.matchAll(rule))
      if (m[0])
        out.push([
          lang === "md" && m[1] ? "k h" : m[1] ? "v" : m[2] ? "s" : m[3] ? "n" : "k",
          m.index,
          m.index + m[0].length,
        ]);
    return { out, mode: lang, last: "" };
  }
  const readonly = new Set(["colors", "fontSizes", "fontWeights"]);
  const functions = new Set(["styled"]);
  for (const m of source.matchAll(/\bconst (\w+)|\bfunction (\w+)|\bimport (\w+) from '\.\//g))
    (m[1] ? readonly : functions).add(m[1] || m[2] || m[3]);
  const stack = [{ m: "js" }];
  let last = "",
    before = "",
    statement = "";
  const put = (c, n) => {
    if (!n) return;
    const part = source.slice(i, i + n);
    out.push([c, i, i + n]);
    if (part.trim()) {
      before = part.trim();
      last = c;
    } else if (/\s/.test(part)) last = c === "m" ? c : "";
    i += n;
  };
  const at = (rule) => {
    rule.lastIndex = i;
    return rule.exec(source)?.[0] ?? "";
  };
  while (i < source.length) {
    const top = stack.at(-1),
      c = source[i];
    let t;
    if (top.m === "css" || top.m === "tpl") {
      if (c === "`") {
        stack.pop();
        put("s", 1);
      } else if (c === "$" && source[i + 1] === "{") {
        put("k", 2);
        stack.push({ m: "js", close: "k" });
      } else if (top.m === "tpl") put("s", at(/(?:\\[^]|\$(?!\{)|[^`$\\])+/y).length || 1);
      else if ((t = at(/\s+/y))) put("", t.length);
      else if ((t = at(/\/\*[^]*?(?:\*\/|$)/y))) put("m", t.length);
      else if ((t = at(/'[^'\n`]*'?|"[^"\n`]*"?/y))) put("s", t.length);
      else if ((t = at(/#[\da-f]+\b/iy))) put("s", t.length);
      else if ((t = at(/[-+]?(?:\d*\.)?\d+(?:%|[a-z]+)?/iy))) put("n", t.length);
      else if ((t = at(/[-\w]+/y))) {
        const start = /^[;{}`]?$/.test(before.slice(-1)) || last === "m";
        put(
          start
            ? /^\s*:/.test(source.slice(i + t.length, i + t.length + 9))
              ? "v"
              : ""
            : source[i + t.length] === "("
              ? "f"
              : "s",
          t.length,
        );
      } else put(c === "&" ? "q" : "", 1);
      continue;
    }
    if (top.m === "jsx") {
      if (c === "<") {
        const end = source[i + 1] === "/";
        stack.push({ m: "tag", end, name: true });
        put("g", end ? 2 : 1);
      } else if (c === "{") {
        put("k", 1);
        stack.push({ m: "js", close: "k" });
      } else put("", at(/[^<{]+/y).length);
      continue;
    }
    if (top.m === "tag") {
      if ((t = at(/\s+/y))) put("", t.length);
      else if (c === ">" || (c === "/" && source[i + 1] === ">")) {
        put("g", c === ">" ? 1 : 2);
        stack.pop();
        if (top.end) stack.pop();
        else if (c === ">") stack.push({ m: "jsx" });
      } else if ((t = at(/[\w.-]+/y))) {
        put(top.name ? (/^[a-z]/.test(t) ? "k" : "y") : "v", t.length);
        top.name = false;
      } else if ((t = at(/'[^'\n]*'?|"[^"\n]*"?/y))) put("s", t.length);
      else if (c === "{") {
        put("k", 1);
        stack.push({ m: "js", close: "k" });
      } else put("", 1);
      continue;
    }
    if ((t = at(/\s+/y))) {
      if (t.includes("\n")) statement = "";
      put("", t.length);
    } else if ((t = at(/\/\/.*|\/\*[^]*?(?:\*\/|$)/y))) put("m", t.length);
    else if ((t = at(/'(?:[^'\\\n]|\\.)*'?|"(?:[^"\\\n]|\\.)*"?/y))) put("s", t.length);
    else if (c === "`") {
      const styled = /(?:styled(?:\.\w+|\([^)]*\))|css|keyframes|createGlobalStyle)$/.test(
        source.slice(Math.max(0, i - 60), i),
      );
      put("s", 1);
      stack.push({ m: styled ? "css" : "tpl" });
    } else if (
      c === "<" &&
      /^(|[(,=?:&|{};>[]|return|=>|&&|\|\|)$/.test(before) &&
      /[\w>/]/.test(source[i + 1] ?? "")
    ) {
      stack.push({ m: "tag", name: true });
      put("g", 1);
    } else if (c === "{") {
      put("", 1);
      stack.push({ m: "js", close: "" });
    } else if (c === "}") {
      put(top.close ?? "", 1);
      if (stack.length > 1) stack.pop();
    } else if ((t = at(/=>/y))) put("k", 2);
    else if ((t = at(/\d[\w.]*/y))) put("n", t.length);
    else if ((t = at(/[\p{L}_$][\p{L}\p{N}_$]*/uy))) {
      const next = source.slice(i + t.length, i + t.length + 8);
      const member = before === ".";
      if (/^(import|export)$/.test(t)) statement = t;
      const call = /^\s*\(/.test(next) || next[0] === "`";
      put(
        member
          ? call
            ? "f"
            : "v"
          : CONTROL.test(t)
            ? "c"
            : WORDS.test(t)
              ? "k"
              : statement === "import"
                ? "v"
                : /^\s*:(?!:)/.test(next)
                  ? "v"
                  : functions.has(t) || call
                    ? "f"
                    : readonly.has(t)
                      ? "r"
                      : "v",
        t.length,
      );
    } else put("", 1);
  }
  return { out, mode: stack.at(-1).m, last };
}
export const symbols = (doc) =>
  [...doc.text.matchAll(/^(?:export )?(?:default )?(const|function) (\w+)/gm)].map((m) => ({
    name: m[2],
    fn: m[1] === "function",
    at: m.index + m[0].length - m[2].length,
    end: (() => {
      const e = doc.text.slice(m.index).search(/\n[`})\]]+;?(?=\n|$)/);
      return e < 0 ? doc.text.indexOf("\n", m.index) : m.index + e + 3;
    })(),
    from: m.index,
  }));
