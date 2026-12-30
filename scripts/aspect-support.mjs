/** Which engine can do what the aspects need, tried on small pages and not read from a table.
 *  Run: node scripts/aspect-support.mjs [chromium|webkit|firefox] */
import * as playwright from "playwright";

const FLAG = `@property --flag { syntax: "none | on"; inherits: false; initial-value: none }`;
const RED = "rgb(255, 0, 0)", BLUE = "rgb(0, 0, 255)";
const color = (selector, pseudo) => ({ selector, pseudo, name: "color" });

const CASES = {
  "a flag reaches ::before of its own element": [`<style>${FLAG} b { --flag: on } @container style(--flag: on) { ::before { content: ""; color: red } }</style><b>a</b>`, color("b", "::before"), RED],
  "a flag reaches ::after of its own element": [`<style>${FLAG} b { --flag: on } @container style(--flag: on) { ::after { content: ""; color: red } }</style><b>a</b>`, color("b", "::after"), RED],
  "a flag reaches its own element": [`<style>${FLAG} b { --flag: on } @container style(--flag: on) { b { color: red } }</style><b>a</b>`, color("b"), RED],
  "a flag reaches a child": [`<style>${FLAG} b { --flag: on } @container style(--flag: on) { i { color: red } }</style><b><i>a</i></b>`, color("i"), RED],
  "a flag reaches a grandchild": [`<style>${FLAG} b { --flag: on } @container style(--flag: on) { u { color: red } }</style><b><i><u>a</u></i></b>`, color("u"), RED],
  "a registered flag that does not inherit leaks into a child's ::before": [`<style>${FLAG} b { --flag: on } @container style(--flag: on) { ::before { content: ""; color: red } }</style><b><i>a</i></b>`, color("i", "::before"), RED],
  "a flag without @property leaks into a child's ::before": [`<style>b { --flag: on } @container style(--flag: on) { ::before { content: ""; color: red } }</style><b><i>a</i></b>`, color("i", "::before"), RED],
  "a list of idents can be registered": [`<style>@property --l { syntax: "none | raised | sunken"; inherits: false; initial-value: none } b { --l: sunken } @container style(--l: sunken) { ::before { content: ""; color: red } }</style><b>a</b>`, color("b", "::before"), RED],
  "a value outside the list falls back to the initial value": [`<style>@property --l { syntax: "none | raised"; inherits: false; initial-value: none } b { --l: riased } @container style(--l: none) { ::before { content: ""; color: red } }</style><b>a</b>`, color("b", "::before"), RED],
  "two flags reach one ::before": [`<style>${FLAG} @property --two { syntax: "none | on"; inherits: false; initial-value: none } b { --flag: on; --two: on } @container style(--flag: on) { ::before { content: ""; color: red } } @container style(--two: on) { ::before { content: ""; background-color: blue } }</style><b>a</b>`, { selector: "b", pseudo: "::before", name: "background-color" }, BLUE],
  "a state of the element is seen inside the query": [`<style>${FLAG} b { --flag: on } @container style(--flag: on) { ::before { content: ""; color: blue } [aria-pressed="true"]::before { color: red } }</style><b aria-pressed="true">a</b>`, color("b", "::before"), RED],
  "var() of a flag that does not inherit is the initial value in ::before": [`<style>@property --e { syntax: "<number>"; inherits: false; initial-value: 0 } b { --e: 7 } b::before { content: ""; z-index: var(--e) }</style><b>a</b>`, { selector: "b", pseudo: "::before", name: "z-index" }, "0"],
  "inherit gives ::before the value of its element": [`<style>@property --e { syntax: "<number>"; inherits: false; initial-value: 0 } b { --e: 7 } b::before { content: ""; --e: inherit; z-index: var(--e) }</style><b>a</b>`, { selector: "b", pseudo: "::before", name: "z-index" }, "7"],
  "inherit works for a property with the syntax *": [`<style>@property --e { syntax: "*"; inherits: false } b { --e: red } b::before { content: ""; --e: inherit; color: var(--e, blue) }</style><b>a</b>`, color("b", "::before"), RED],
  "var(--unset, inherit) takes the value of the scene": [`<style>@property --e { syntax: "*"; inherits: false } @property --s { syntax: "<angle>"; inherits: true; initial-value: 1deg } body { --s: 9deg } b::before { content: ""; --s: var(--e, inherit); color: blue }</style><b>a</b>`, { selector: "b", pseudo: "::before", name: "--s" }, "9deg"],
  "a lit thing takes the lamp as its light": [`<style>@property --a { syntax: "<angle>"; inherits: true; initial-value: 1deg } @property --lamp { syntax: "*"; inherits: false } body { --a: 9deg } b { --lamp: 40deg } b::before { content: ""; --lamp: inherit; --a: var(--lamp, inherit) }</style><b>a</b>`, { selector: "b", pseudo: "::before", name: "--a" }, "40deg"],
  "without a lamp it keeps the light of the scene": [`<style>@property --a { syntax: "<angle>"; inherits: true; initial-value: 1deg } @property --lamp { syntax: "*"; inherits: false } body { --a: 9deg } b::before { content: ""; --lamp: inherit; --a: var(--lamp, inherit) }</style><b>a</b>`, { selector: "b", pseudo: "::before", name: "--a" }, "9deg"],
  "or between two style queries": [`<style>${FLAG} b { --flag: on } @container style(--flag: none) or style(--flag: on) { ::before { content: ""; color: red } }</style><b>a</b>`, color("b", "::before"), RED],
  "::before fills an element without position: relative": [`<style>div { padding: 50px } b { display: block; inline-size: 100px; block-size: 40px } b::before { content: ""; position: absolute; inset: 0 }</style><div><b></b></div>`, { selector: "b", pseudo: "::before", name: "width" }, "100px"],
  "the element is the anchor of its ::before by itself": [`<style>div { padding: 50px } b { display: block; inline-size: 100px; block-size: 40px } b::before { content: ""; position: absolute; position-anchor: auto; inset: auto; inline-size: anchor-size(width, 1px) }</style><div><b></b></div>`, { selector: "b", pseudo: "::before", name: "width" }, "100px"],
  "a control: a button with the flag draws ::before": [`<style>${FLAG} button:not([data-off]) { --flag: on } button { position: relative; inline-size: 90px; block-size: 40px } @container style(--flag: on) { ::before { content: ""; position: absolute; inset: 0; background: red } }</style><button></button>`, { selector: "button", drawn: true }, true],
  "an input draws ::before": [`<style>${FLAG} input:not([data-off]) { --flag: on } input { position: relative; inline-size: 90px; block-size: 40px } @container style(--flag: on) { ::before { content: ""; position: absolute; inset: 0; background: red } }</style><input>`, { selector: "input", drawn: true }, true],
  "if() reads a flag of its own element": [`<style>${FLAG} b { --flag: on; color: if(style(--flag: on): red; else: blue) }</style><b>a</b>`, color("b"), RED],
  "@function": [`<style>@function --f() { result: red } b { color: --f() }</style><b>a</b>`, color("b"), RED],
  "@mixin and @apply": [`<style>@mixin --m() { color: red } b { @apply --m; }</style><b>a</b>`, color("b"), RED],
  "@mixin reaches ::before": [`<style>@mixin --m() { &::before { content: ""; color: red } } b { @apply --m; }</style><b>a</b>`, color("b", "::before"), RED],
  "border-shape": [`<style>b { color: blue } @supports (border-shape: circle(50%)) { b { color: red } }</style><b>a</b>`, color("b"), RED],
  "an unknown property value keeps the floor": [`<style>b { color: red; color: if(style(--nope: 1): blue; else: red) }</style><b>a</b>`, color("b"), RED],
};

const only = process.argv.slice(2);
const rows = Object.fromEntries(Object.keys(CASES).map((name) => [name, {}]));
for (const engine of only.length ? only : ["chromium", "webkit", "firefox"]) {
  const browser = await playwright[engine].launch();
  try {
    const page = await browser.newPage();
    for (const [name, [html, what, yes]] of Object.entries(CASES)) {
      await page.setContent(`<!doctype html>${html}`);
      const box = page.locator(what.selector).first();
      let found;
      if (what.drawn) {
        const lit = await box.screenshot();
        await box.evaluate((node) => node.setAttribute("data-off", ""));   // Firefox does not paint again for a flag in an inline style
        found = !lit.equals(await box.screenshot());
      } else found = await box.evaluate((node, { pseudo, name }) => getComputedStyle(node, pseudo).getPropertyValue(name), what);
      rows[name][engine] = found === yes ? "yes" : "no";
    }
    rows["version"] = { ...rows["version"], [engine]: browser.version() };
  } finally { await browser.close(); }
}
console.table(rows);
