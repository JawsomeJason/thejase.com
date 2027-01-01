import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { aspectProblems, contractOf, recordProblems, surfaceProblems } from "./check-aspects.mjs";
import { KEPT, kindOf } from "./css-inventory.mjs";
import { readSources } from "./read-css.mjs";

const files = readSources(path.join(import.meta.dirname, ".."));
const CONTRACT = "src/styles/aspects/contract.css", RELIEF = "src/styles/aspects/relief.css", BUTTON = "src/components/Button.astro", INK = "src/styles/aspects/foil-ink.css", PRINTED = "src/styles/aspects/printed-ink.css";
const after = (file, from, to) => {
  assert.ok(files[file].includes(from), `${file} no longer has ${from}`);
  return aspectProblems({ ...files, [file]: files[file].replace(from, to) });
};
const added = (css) => aspectProblems({ ...files, "src/styles/new.css": css });

test("the site keeps the contract", () => assert.deepEqual(aspectProblems(files), []));

const page = (markup) => aspectProblems({ ...files, "src/pages/new.astro": markup });
const LOOK = /the class "raised" says how/, VARIANT = /the variant "(?:raised|ghost)" says how/;
for (const markup of ["<i class='raised' />", "<i class=raised />", '<i class:list={["tile", "raised"]} />', "<i class:list={{ raised: isOn }} />", '<i class={isOn ? "raised" : ""} />', "<i class={`tile raised ${size}`} />", '<script>tile.classList.add("raised")</script>', '<script>tile.classList.toggle("raised", !isOpen)</script>', '<script>tile.className = "tile raised"</script>', '<script>make("div", { className: "chip raised" })</script>'])
  test(`red: a class that names a look, as ${markup}`, () => assert.match(page(markup).join("\n"), LOOK));
for (const code of ['type Variant = "primary" | "ghost";', "type Look = { variant?: 'raised' };", '<Button variant="raised">Play</Button>', '<b data-variant="raised" />', "<style>.card[data-variant='raised'] { color: red }</style>", "<style>.card[data-variant=raised] { color: red }</style>"])
  test(`red: a variant that names a look, as ${code}`, () => assert.match(page(code).join("\n"), VARIANT));
test("a word that is compared or read is no class", () => assert.deepEqual(page('<i class={side === "raised" ? "tile" : KINDS["raised"]} />'), []));

const BOX = "position: relative; isolation: isolate";
for (const css of [
  `.field:has(> input) { ${BOX}; --thejase-relief: debossed }`, `.tile:not(img) { ${BOX}; --thejase-relief: embossed }`,
  ".resume .button { --thejase-relief: inherit }", `.a { ${BOX} } .a.is-open { --thejase-relief: embossed }`,
  `.a > #b { position: fixed; isolation: isolate; --thejase-relief: embossed }`,
  `.a, .b { ${BOX} } .a { --thejase-relief: embossed }`, `.a { ${BOX} } .night .a { --thejase-relief: embossed }`,
  `.a { ${BOX}; &[data-kind="gift"] { --thejase-relief: embossed } }`,
]) test(`green: ${css}`, () => assert.deepEqual(added(css), []));

for (const [name, problems, message] of [
  ["a query for a property that nobody registered", () => added("@container style(--thejase-glow: on) { ::before { color: red } }"), /--thejase-glow is no flag/],
  ["a ::before inside :is()", () => added(".b:is(.a:not(.c)::before, .d) { color: red }"), /drops ::before inside :is\(\)/],
  ["a flag that takes an option with other words", () => after(BUTTON, 'syntax: "dome | plateau | plain"', 'syntax: "yes | no"'), /has no word "var\(--thejase-shape-button\)"/],
  ["a wrong word in a style attribute", () => page('<i style="--thejase-relief: embosed" />'), /has no word "embosed"/],
  ["two aspects that write a part of one property", () => after("src/styles/aspects/lit.css", "animation: lit 1ms paused", "animation: lit 1ms paused; outline-color: red"), /outline(?:-color)? of ::before belongs to/],
  ["a class that names a look", () => added(".raised { color: red }"), /new\.css:1: the class "raised" says how a thing looks/],
  ...["formed", "formed-inside", "tiled", "tiled-fade", "cut", "cut-bottom-left", "foiled", "foiled-ink", "hologram"].map((name) => [`the class ${name}, which left`, () => after(BUTTON, "<slot />", `<i class="${name}" /><slot />`), new RegExp(`the class "${name}" says how`)]),
  ["a class that names a look, in the markup alone", () => after(BUTTON, "<slot />", '<i class="embossed" /><slot />'), /the class "embossed" says how/],
  ["a variant that names a look, in the type", () => after(BUTTON, '"secondary"', '"outline"'), /the variant "outline" says how/],
  ["a variant that names a look, in the CSS", () => added('.card[data-variant="solid"] { color: red }'), /the variant "solid" says how/],
  ["a class that says it throws a shade", () => page('<i class="layer casts"></i>'), /the class "casts" says how/],
  ["a look in the middle of a name", () => added(".save-tint-card { color: red }"), /the class "save-tint-card" says how/],
  ["a kept class in another file", () => added(".shine { color: red }"), /the class "shine" says how/],
  ["the word of a kept class in another name", () => page('<b class="save-shine"></b>'), /the class "save-shine" says how/],
  ["the word of a shape in a class", () => page('<b class="pillow-button"></b>'), /the class "pillow-button" says how/],
  ["an earlier word for a shape", () => added(".card { position: relative; isolation: isolate; --thejase-relief-shape: soft }"), /has no word "soft"/],
  ["a flag that is not registered", () => after(RELIEF, "style(--thejase-relief: debossed)", "style(--thejase-shiny: yes)"), /--thejase-shiny is no flag/],
  ["a flag that inherits", () => after(CONTRACT, 'syntax: "plain | foiled"; inherits: false', 'syntax: "plain | foiled"; inherits: true'), /the flag --thejase-finish inherits/],
  ["a wrong word for a flag", () => after(BUTTON, "--thejase-relief: embossed", "--thejase-relief: embosed"), /has no word "embosed"/],
  ["a wrong word in a query", () => after(RELIEF, "style(--thejase-relief: debossed)", "style(--thejase-relief: sunken)"), /has no word "sunken"/],
  ["a component that asks for a flag", () => added("@container style(--thejase-relief: embossed) { ::before { color: red } }"), /only the file of an aspect asks/],
  ["an aspect that styles a component", () => after(RELIEF, "::before { --_relief-depth: var(--thejase-elevation) }", ".button::before { --_relief-depth: 1 }"), /"\.button::before" is not of this aspect/],
  ["an aspect that styles what did not ask", () => aspectProblems({ ...files, [RELIEF]: `${files[RELIEF]}\n::before { color: red }` }), /stands outside a style query/],
  ["two aspects that write one property", () => after("src/styles/aspects/lit.css", "animation: lit 1ms paused", "animation: lit 1ms paused; box-shadow: none"), /box-shadow of ::before belongs to/],
  ["two aspects that give the box another value", () => after("src/styles/aspects/finish.css", "z-index: -1", "z-index: 1"), /z-index of ::before belongs to/],
  ["a script that writes a flag", () => aspectProblems({ ...files, "src/scripts/x.js": 'tile.style.setProperty("--thejase-relief", "flat")' }), /a script writes the flag --thejase-relief/],
  ["an aspect that WebKit does not paint again", () => after("src/styles/aspects/finish.css", " + 0cqw", ""), /finish\.css: WebKit 27\.2 keeps the old look/],
  ["an ink that styles more than its letters", () => aspectProblems({ ...files, [INK]: `${files[INK]}\n@container style(--thejase-ink: foiled) { .price { color: red } }` }), /"\.price" is not of this aspect/],
  ...['@import "../../site/brands.css";', '@layer materials { .word-ink { mask: url("../../assets/paper/linen.webp") } }', '@layer materials { .word-ink { mask: image-set("linen.webp" 1x) } }', "@layer materials { [data-brand] .word-ink { color: red } }"].map((css) => [`an ink that reaches out of its file, as ${css}`, () => aspectProblems({ ...files, [PRINTED]: `${css}\n${files[PRINTED]}` }), /printed-ink\.css: an ink reaches out/]),
  ...[".price svg", "svg path", "svg.price"].map((selector) => [`an ink that styles another drawing, as ${selector}`, () => aspectProblems({ ...files, [PRINTED]: `${files[PRINTED]}\n@container style(--thejase-ink: printed) { ${selector} { color: red } }` }), /is not of this aspect/]),
  ["an ink that styles a drawing without the flag", () => aspectProblems({ ...files, [PRINTED]: `${files[PRINTED]}\n@layer materials { svg { color: red } }` }), /"svg" stands outside a style query/],
  ["a relief that styles the letters of a word", () => aspectProblems({ ...files, [RELIEF]: `${files[RELIEF]}\n@container style(--thejase-relief: embossed) { .word-ink { color: red } }` }), /"\.word-ink" is not of this aspect/],
  ["a flag on an input", () => added(".ask input { position: relative; isolation: isolate; --thejase-relief: debossed }"), /draws no ::before/],
  ["a thing without the box that a flag needs", () => added(".card { position: relative; --thejase-relief: embossed }"), /has no isolation/],
]) test(`red: ${name}`, () => assert.match(problems().join("\n"), message));

test("a page may switch a look off without a box, and an exhibit names its classes as it likes", () => {
  assert.deepEqual(added(".resume .button { --thejase-relief: flat }"), []);
  assert.deepEqual(added('.card { position: relative; isolation: isolate } .card:is([data-kind="gift"], [data-kind="note"]) { --thejase-relief: embossed }'), []);
  assert.deepEqual(aspectProblems({ ...files, "src/exhibits/hgtv/x.css": ".raised { color: red }" }), []);
});

test("the contract has the words of the relief, and the light of the scene inherits", () => {
  const contract = contractOf(files[CONTRACT]);
  assert.deepEqual(contract["--thejase-relief"], { values: ["flat", "embossed", "debossed", "swollen", "raised"], inherits: false, initial: "flat" });
  assert.ok(contract["--thejase-light-azimuth"].inherits && !contract["--thejase-elevation"].inherits);
});

test("the inventory tells a thing, a look and a state apart", () => {
  assert.deepEqual([".button > svg", ".button:hover", ".formed:hover", '[aria-pressed="true"]', ".is-open", ".relief-shade"].map(kindOf), ["thing", "state", "look", "state", "state", "thing"]);
});

const surfaces = (text, file = "src/pages/new.astro") => surfaceProblems({ ...files, [file]: text }).join("\n");
for (const [name, text, message] of [
  ["a card that is a button", '<button class="gift-card">Open</button>', /"gift-card" names a surface/],
  ["a card that is a control by its role", '<div class="card" role="button">Open</div>', /"card" names a surface/],
  ["a list of cards that holds controls", '<ul class="cards">{ALL.map((one) => <li><button type="button" class="sample">{one}</button></li>)}</ul>', /"cards" holds controls/],
  ["a card that goes down", "<style>.gift-card:active { --thejase-relief: debossed }</style>", /"gift-card" goes down/],
  ["a box that goes down and is no control", '<div class="box">Open</div><style>.box { &:active { --thejase-relief: debossed } }</style>', /"box" goes down/],
]) test(`red: ${name}`, () => assert.match(surfaces(text), message));
test("green: a tile that is a link, and a card with a button in it", () => {
  assert.equal(surfaces('<ul class="tiles">{ALL.map((one) => <li><a href="/" class="sample-tile">{one}</a></li>)}</ul><article class="card"><button class="button">Save</button></article>'), "");
  assert.equal(surfaces('<a class="key" href="/">1</a><style>.key:active { --thejase-relief: debossed }</style>'), "");
});

const record = readFileSync(path.join(import.meta.dirname, "../docs/adr/0025-a-class-says-what-a-property-says-how.md"), "utf8");
const contract = contractOf(files[CONTRACT]);
test("the record has each kept class with its reason, and no other", () => {
  assert.deepEqual(recordProblems(record, contract, KEPT), []);
  const { shine, ...others } = KEPT;
  assert.match(recordProblems(record, contract, others).join("\n"), /the class shine, and the code does not/);
  assert.match(recordProblems(record, contract, { ...KEPT, "wide-row": { why: "", in: [] } }).join("\n"), /no class wide-row/);
  assert.match(recordProblems(record, contract, { ...KEPT, shine: { ...shine, why: "Because." } }).join("\n"), /the reason for the class shine/);
});

test("the record has each property of the contract as it is registered, and no other", () => {
  const says = (contract) => recordProblems(record, contract, KEPT).join("\n"), { "--thejase-finish": finish, ...without } = contract;
  assert.ok(Object.keys(contract).length > 20, "the contract was not read");
  assert.match(says(without), /the property --thejase-finish, and the code does not/);
  assert.match(says({ ...contract, "--thejase-scent": finish }), /no property --thejase-scent/);
  assert.match(says({ ...contract, "--thejase-finish": { ...finish, inherits: true } }), /--thejase-finish inherits/);
  assert.match(says({ ...contract, "--thejase-finish": { ...finish, values: ["plain", "foiled", "dim"] } }), /--thejase-finish has the words plain, foiled, dim/);
  assert.match(recordProblems(record.replace("`--thejase-edge-width`", "`--thejase-rim-width`"), contract, KEPT).join("\n"), /no property --thejase-edge-width[\s\S]*the property --thejase-rim-width/);
});
