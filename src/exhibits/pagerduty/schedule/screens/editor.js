import { escape, icon } from "../lib/dom.js";
import { WEEKDAYS, clock, span, writeDate } from "../lib/dates.js";
import { zones } from "../data/zones.js";
import { personFieldView } from "../components/person-field.js";
import { teamView } from "../components/team.js";
import { timelineView } from "../components/timeline.js";

export const VIEWS = ["4 Days", "1 Week", "2 Weeks", "1 Month"];
const option = (value, text, chosen) => `<option value="${value}"${String(value) === String(chosen) ? " selected" : ""}>${text}</option>`;
const HELP = { time: "Use a time such as 09:00", start: "Use a date such as 2015/7/1", every: "Use a number from 1 to 999" };
const step = (number, title) => `<h3><b>Step ${number}</b> : ${title}</h3>`;

function layerView(layer, at, { picking, held, texts, wrong }) {
  const { id, type, handoff, unit } = layer;
  const keys = (name) => `data-layer="${id}" data-field="${name}" data-key="${name}-${id}"`;
  const text = (name, value) => escape(texts[`${name}-${id}`] ?? value);
  const fault = (name) => (wrong[`${name}-${id}`] ? ` aria-invalid="true" aria-describedby="wrong-${name}-${id}"` : "");
  const help = (name) => (wrong[`${name}-${id}`] ? `<p class="error" id="wrong-${name}-${id}" role="alert">${HELP[name]}</p>` : "");
  const onWeekday = type === "weekly" || (type === "custom" && unit === "weeks");
  const custom =
    type === "custom"
      ? `<p><label>Shift length <input class="field number" type="text" inputmode="numeric" ${keys("every")} value="${text("every", layer.every)}"${fault("every")}></label> <select class="field" ${keys("unit")} aria-label="Unit">${["hours", "days", "weeks"].map((one) => option(one, one, unit)).join("")}</select></p>`
      : "";
  return `
<section class="layer" aria-labelledby="layer-${id}">
  <header><h2 id="layer-${id}">${icon("move")} Layer ${at + 1}</h2>${layer.isNew ? "<em>*NEW*</em>" : ""}<button type="button" class="link" data-act="remove-layer" data-layer="${id}" data-key="remove-layer-${id}" aria-label="Remove Layer ${at + 1}">${icon("cross")}</button></header>
  <section>
    ${step(1, "Add users")}
    ${teamView(layer, held)}
    ${personFieldView(layer, picking)}
  </section>
  <section>
    ${step(2, "Set up an on-call rotation")}
    <p><label>Rotation type <select class="field" ${keys("type")}>${["daily", "weekly", "custom"].map((one) => option(one, one, type)).join("")}</select></label></p>
    ${custom}
    <p><label>Handoff time ${onWeekday ? `<select class="field" ${keys("weekday")}>${WEEKDAYS.map((name, i) => option(i, name, handoff.weekday)).join("")}</select></label> <input class="field time" type="text" aria-label="Handoff hour"` : '<input class="field time" type="text"'} ${keys("time")} value="${text("time", clock(handoff.time))}"${fault("time")}>${onWeekday ? "" : "</label>"}</p>
    ${help("every")}${help("time")}
    <p class="limit"><label inert><input type="checkbox" disabled> Restrict on-call shifts to specific times</label> ${icon("ask")}</p>
  </section>
  <section>
    ${step(3, "Start time for this layer")}
    <input class="field date" type="text" ${keys("start")} aria-label="Start date" value="${text("start", writeDate(layer.start))}"${fault("start")}>
    ${help("start")}
  </section>
</section>`;
}

export function editorView({ draft, view, range, now, rows, final, openShift, tabStops, error, ...editing }) {
  const isNew = draft.id === null;
  return `
<form class="editor" novalidate>
  <h1><input class="field" type="text" data-field="name" data-key="name" aria-label="Schedule name" placeholder="Schedule name"${error ? ' aria-invalid="true" aria-describedby="name-error"' : ""} value="${escape(draft.name)}" autocomplete="off"></h1>
  ${error ? `<p class="error" id="name-error" role="alert">${error}</p>` : ""}
  <p class="zone"><label>${icon("globe")} Time zone <select class="field" data-field="zone" data-key="zone">${zones.map(({ id, name, utc }) => option(id, `(UTC${utc}) ${name}`, draft.zone)).join("")}</select></label></p>
  ${draft.layers.map((layer, at) => layerView(layer, at, { ...editing })).join("")}
  <p class="after"><button type="button" class="button primary" data-act="add-layer" data-key="add-layer">${icon("plus")}Add Another Layer</button><button type="submit" class="button primary" data-key="save">${isNew ? "Create Schedule" : "Save Changes"}</button></p>
  <section class="calendar" aria-label="Calendar">
    <header>
      <button type="button" class="button" data-act="today" data-key="today">Today</button><button type="button" class="button" data-act="back" data-key="back" aria-label="Earlier">${icon("back")}</button><button type="button" class="button" data-act="on" data-key="on" aria-label="Later">${icon("on")}</button>
      <output>${span(range.from, range.to)}</output>
      <fieldset class="choices"><legend>View:</legend>${VIEWS.map((one) => `<label><input type="radio" name="view" value="${one}" data-field="view" data-key="view-${one}"${one === view ? " checked" : ""}>${one}</label>`).join("")}</fieldset>
    </header>
    ${timelineView({ title: "Configuration Layers", rows: rows.map((shifts, at) => ({ name: `Layer ${at + 1}`, key: `layer${at + 1}`, shifts })), range, now, openShift, tabStops })}
    ${timelineView({ title: "Final Schedule", rows: [{ key: "final", shifts: final }], range, now, openShift, tabStops })}
  </section>
</form>`;
}
