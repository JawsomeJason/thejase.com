/* What the language and the extension offer at the cursor. */

import { langOf, lex } from "./language.js";
import { doc } from "./state.js";
import { GROUPS, groupFor, valuesInStyles } from "./values.js";

const CSS_COLORS =
  "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkturquoise darkviolet deeppink deepskyblue dimgray dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightpink lightsalmon lightseagreen lightskyblue lightslategray lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen".split(
    " ",
  );

const CSS_PROPS =
  "align-content align-items align-self animation background background-color background-image border border-bottom border-color border-left border-radius border-right border-style border-top border-width bottom box-shadow box-sizing color cursor display flex flex-basis flex-direction flex-grow flex-shrink flex-wrap font font-family font-size font-style font-weight grid-template-columns height justify-content left letter-spacing line-height list-style margin margin-bottom margin-left margin-right margin-top max-height max-width min-height min-width opacity outline overflow padding padding-bottom padding-left padding-right padding-top position right text-align text-decoration text-overflow text-transform top transform transition vertical-align visibility white-space width word-break z-index".split(
    " ",
  );

const CSS_VALUES = {
  "font-size": "large larger medium small smaller x-large x-small xx-large xx-small",
  "font-weight": "100 200 300 400 500 600 700 800 900 bold bolder lighter normal",
  display: "block flex grid inline inline-block inline-flex inline-grid none",
  "align-items": "baseline center flex-end flex-start stretch",
  "justify-content": "center flex-end flex-start space-around space-between space-evenly",
  "text-align": "center end justify left right start",
  position: "absolute fixed relative static sticky",
  cursor: "default help move not-allowed pointer text wait",
  "white-space": "normal nowrap pre pre-line pre-wrap",
  margin: "auto",
  width: "auto max-content min-content",
  height: "auto",
  overflow: "auto hidden scroll visible",
};
const JS_WORDS =
  "async await break case catch class const continue default delete do else export extends false finally for function if import in instanceof let new null return super switch this throw true try typeof undefined var void while".split(
    " ",
  );
const pen = document.createElement("canvas").getContext("2d");
export const hexOf = (name) => {
  pen.fillStyle = "#000";
  pen.fillStyle = name;
  return pen.fillStyle;
};

export function place(at = doc.b) {
  const lang = langOf(doc.path);
  const before = doc.text.slice(0, at);
  const { mode, last } = lex(before, lang);
  return { mode, last, before, lang };
}

export function offers() {
  const { mode, last, before, lang } = place();
  if (lang !== "js" || last === "m" || mode === "tpl" || mode === "jsx" || mode === "tag") return null;
  if (mode === "css") {
    const piece = before.slice(before.search(/[^;{}`]*$/));
    const value = piece.match(/^\s*([\w-]+)\s*:([^]*)$/);
    const word = before.match(/[\w#-]*$/)[0];
    if (!value) return { word, items: CSS_PROPS.map((label) => ({ label, kind: "wrench", insert: label })) };
    const prop = value[1],
      group = groupFor(prop);
    const items = valuesInStyles(group).map((t) => ({
      label: t.name,
      kind: group === "colors" ? "color" : group === "fontSizes" ? "unit" : "value",
      color: group === "colors" ? t.value : "",
      insert: `\${${group}.${t.name}}`,
      detail: `${group}.${t.name}`,
      doc: t.doc,
    }));
    if (group === "colors")
      items.push(
        ...[...CSS_COLORS, "currentColor", "transparent"].map((label) => ({
          label,
          kind: "color",
          color: label,
          insert: label,
          css: true,
        })),
      );
    items.push(
      ...`${CSS_VALUES[prop] ?? ""} inherit initial unset`
        .trim()
        .split(" ")
        .map((label) => ({ label, kind: "value", insert: label })),
    );
    return { word, prop, items };
  }
  if (last === "s" && !/\w$/.test(before.replace(/['"`]$/, "'"))) return null;
  if (
    /(['"])(?:(?!\1)[^\\\n]|\\.)*$/.test(
      before
        .split("\n")
        .pop()
        .replace(/(['"`])(?:(?!\1).)*\1/g, ""),
    ) &&
    last === "s"
  )
    return null;
  const member = before.match(/([\w$]+)\.([\w$]*)$/);
  if (member) {
    if (!GROUPS.includes(member[1])) return null;
    return {
      word: member[2],
      member: true,
      items: valuesInStyles(member[1])
        .map((t) => ({
          label: t.name,
          kind: "field",
          insert: t.name,
          detail: `(property) ${t.name}: ${t.type}`,
          doc: t.doc,
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    };
  }
  const seen = new Map();
  for (const m of doc.text.matchAll(/\bconst (\w+)|\bfunction (\w+)|\bimport (\w+)|\bimport \{([^}]*)\}/g))
    for (const name of (m[1] || m[2] || m[3] || m[4]).split(/[\s,]+/).filter(Boolean))
      seen.set(name, m[1] ? "constant" : m[2] ? "method" : "constant");
  const items = [...seen]
    .map(([label, kind]) => ({
      label,
      kind,
      insert: label,
      detail: `${kind === "method" ? "function" : "const"} ${label}`,
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return {
    word: before.match(/[\p{L}\p{N}_$]*$/u)[0],
    items: [...items, ...JS_WORDS.map((label) => ({ label, kind: "keyword", insert: label, detail: label }))],
  };
}
