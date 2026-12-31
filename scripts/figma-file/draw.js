const collection = figma.variables.createVariableCollection("thejase.com");
const mode = collection.modes[0].modeId;
const variables = new Map();
for (const { name, type, scopes, css } of PLAN.variables) {
  const one = figma.variables.createVariable(name, collection, type);
  one.scopes = scopes;
  one.setVariableCodeSyntax("WEB", `var(${css})`);
  variables.set(name, one);
}
for (const { name, type, value, alias } of PLAN.variables) {
  const [r, g, b, a] = type === "COLOR" && !alias ? value : [];
  variables.get(name).setValueForMode(mode, alias ? { type: "VARIABLE_ALIAS", id: variables.get(alias).id } : type === "COLOR" ? { r, g, b, a } : value);
}

const texts = new Map();
for (const { name, family, style, size, percent, variable } of PLAN.texts) {
  const fontName = { family, style };
  await figma.loadFontAsync(fontName);
  const one = Object.assign(figma.createTextStyle(), { name, fontName, fontSize: size, lineHeight: { unit: "PERCENT", value: percent } });
  if (variable) one.setBoundVariable("fontSize", variables.get(variable));
  texts.set(name, { id: one.id, fontName });
}

const effects = new Map();
for (const { name, layers } of PLAN.effects) {
  const one = Object.assign(figma.createEffectStyle(), { name });
  one.effects = layers.map(({ inset, x, y, blur, spread, color: [r, g, b, a] }) => ({ type: inset ? "INNER_SHADOW" : "DROP_SHADOW", color: { r, g, b, a }, offset: { x, y }, radius: blur, spread, visible: true, blendMode: "NORMAL" }));
  effects.set(name, one.id);
}

const paint = (name) => [figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", variables.get(name))];
const bind = (node, fields) => { for (const [field, name] of Object.entries(fields)) node.setBoundVariable(field, variables.get(name)); };
const round = (node, name) => bind(node, { topLeftRadius: name, topRightRadius: name, bottomLeftRadius: name, bottomRightRadius: name });
const sheetOf = (page, name) => { const { value: [r, g, b] } = PLAN.variables.find((one) => one.name === "color/background"); page.name = name; page.backgrounds = [{ type: "SOLID", color: { r, g, b } }]; return page; };
async function words(parent, name, characters, style, color) {
  const node = figma.createText();
  node.fontName = texts.get(style).fontName;
  node.name = name;
  node.characters = characters;
  parent.appendChild(node);
  await node.setTextStyleIdAsync(texts.get(style).id);
  node.fills = paint(color);
  return node;
}
const say = (owner, name, node) => { node.componentPropertyReferences = { characters: owner.addComponentProperty(name, "TEXT", node.characters) }; };

const about = sheetOf(figma.currentPage, "About");
const card = Object.assign(figma.createFrame(), { name: "About", layoutMode: "VERTICAL", x: 80, y: 80, fills: paint("color/background") });
card.resize(720, 100);
card.primaryAxisSizingMode = "AUTO";
bind(card, { paddingLeft: "spacing/xl", paddingRight: "spacing/xl", paddingTop: "spacing/xl", paddingBottom: "spacing/xl", itemSpacing: "spacing/lg" });
for (const node of [await words(card, "Title", PLAN.title, "text/heading", "color/text"), await words(card, "Text", PLAN.says, "text/text", "color/text"), await words(card, "Sizes", PLAN.sizes, "text/text", "color/text")]) {
  node.layoutSizingHorizontal = "FILL";
  node.textAutoResize = "HEIGHT";
}

const sheet = sheetOf(figma.createPage(), "Components");
await figma.setCurrentPageAsync(sheet);
const buttons = [], labels = [];
for (const [role, ground, ink] of [["Primary", "color/on-brand", "color/brand"], ["Secondary", "color/brand", "color/on-brand"]]) for (const relief of ["Embossed", "Debossed", "Flat"]) {
  const button = Object.assign(figma.createComponent(), { name: `Role=${role}, Relief=${relief}`, layoutMode: "HORIZONTAL", primaryAxisSizingMode: "AUTO", counterAxisSizingMode: "FIXED", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER", clipsContent: false, fills: [] });
  bind(button, { height: "size/target", minWidth: "size/target", paddingLeft: "spacing/md", paddingRight: "spacing/md" });
  const pill = Object.assign(figma.createRectangle(), { name: "Pill" });
  button.appendChild(pill);
  pill.layoutPositioning = "ABSOLUTE";
  labels.push(await words(button, "Label", "Button", "text/control", ink));
  pill.resize(button.width, PLAN.pill);
  Object.assign(pill, { x: 0, y: (button.height - PLAN.pill) / 2, constraints: { horizontal: "STRETCH", vertical: "CENTER" }, fills: paint(ground) });
  bind(pill, { height: "size/control" });
  round(pill, "radius/full");
  if (relief !== "Flat") await pill.setEffectStyleIdAsync(effects.get(`shadow/${relief.toLowerCase()}`));
  buttons.push(button);
}
const set = Object.assign(figma.combineAsVariants(buttons, sheet), { name: "Button", x: 80, y: 80, fills: paint("color/background"), description: "The role says what the button does. The code draws it embossed at rest, and debossed under a press." });
for (const [at, button] of buttons.entries()) Object.assign(button, { x: 32 + Math.floor(at / 3) * 144, y: 32 + (at % 3) * 76 });
set.resizeWithoutConstraints(300, 260);
const label = set.addComponentProperty("Label", "TEXT", "Button");
for (const node of labels) node.componentPropertyReferences = { characters: label };

const tile = Object.assign(figma.createComponent(), { name: "Tile", layoutMode: "VERTICAL", x: 460, y: 80, primaryAxisSizingMode: "FIXED", counterAxisSizingMode: "FIXED", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER", clipsContent: false, fills: paint("color/background"), description: "A tile of the wall while nobody touches it." });
tile.resize(320, 200);
round(tile, "radius/tile");
await tile.setEffectStyleIdAsync(effects.get("shadow/tile"));
say(tile, "Title", await words(tile, "Title", "Tile", "text/heading", "color/text"));

const field = Object.assign(figma.createComponent(), { name: "Field", layoutMode: "VERTICAL", x: 460, y: 340, clipsContent: false, fills: [], description: "A label and a field that is pressed into the paper." });
field.resize(320, 80);
Object.assign(field, { primaryAxisSizingMode: "AUTO", counterAxisSizingMode: "FIXED" });
bind(field, { itemSpacing: "spacing/xs" });
say(field, "Label", await words(field, "Label", "Label", "text/label", "color/text"));
const hollow = Object.assign(figma.createFrame(), { name: "Input", layoutMode: "HORIZONTAL", fills: paint("color/background") });
field.appendChild(hollow);
Object.assign(hollow, { layoutSizingHorizontal: "FILL", counterAxisSizingMode: "AUTO", counterAxisAlignItems: "CENTER", minHeight: 48 });
bind(hollow, { paddingLeft: "spacing/md", paddingRight: "spacing/md", paddingTop: "spacing/sm", paddingBottom: "spacing/sm" });
round(hollow, "radius/lg");
await hollow.setEffectStyleIdAsync(effects.get("shadow/field"));
say(field, "Hint", await words(hollow, "Hint", "Hint", "text/text", "color/text-muted"));
