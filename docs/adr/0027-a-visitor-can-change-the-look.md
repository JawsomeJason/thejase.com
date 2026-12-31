---
status: proposed
date: 2026-12-30
decision-makers: Jason
---

# 0027 - A visitor can change the look, and only with values from one list

## Context and Problem Statement

The paper, the lamp and the tiles of the site follow registered properties. A visitor who opens the site controls can set them. How do the controls stay in step with the properties, and how does the page stay whole?

## Decision Drivers

- A visitor cannot reach a broken page, also not with a link from somebody else.
- A new property gets a control without new code.
- A page without a choice loads nothing for the controls before its first paint, except a few lines.
- A choice stays from page to page, and the first look does not flash.

## Considered Options

- One list of properties and values, and a panel that is built from it
- A panel with code for each control
- Finished themes in place of single properties

## Decision Outcome

Chosen option: "One list of properties and values, and a panel that is built from it", because the list limits the panel and the link at one place.

- `PLAYABLE` in `src/site/controls.ts` is the list. `NOT_PLAYABLE` names the other properties of the whole page, with the reason.
- The words of the controls are in `src/content/controls.json`.
- The sign in the footer fetches the panel when somebody reaches for it. The panel is the example `panel` of its page in the design system, and its styles come with `/look.js`.
- A choice stays in `sessionStorage`, so it ends with the tab. A copied link carries the choices to other people.
- `src/scripts/look-first.js` stands in the head and writes the choices before the first paint. For a link with a look, the page also waits for `/look.js`, which checks each value.
- The choices stand in a sheet and not in the style of an element. Firefox does not paint a flag that a script writes there, see [0025](0025-a-class-says-what-a-property-says-how.md).
- A wish of the system wins over a choice. The panel says so in a sentence.

### Consequences

- Good, because a link with an unknown property or value changes nothing.
- Good, because the panel shows which property a control sets.
- Bad, because each page carries the few lines of `look-first.js`.
- Bad, because the choices are gone when the tab closes.
- Bad, because a combination of choices can look worse than the site. The panel warns when a mixed paper makes the text hard to read, and it does not stop anybody.

### Confirmation

Both commands pass. The first one fails when a property of the whole page has neither a control nor a reason. It also fails when a control sets something that the contract does not know.

```sh
node --test scripts/controls.test.mjs
pnpm build && node --test scripts/controls-in-browser.test.mjs
```

## Pros and Cons of the Options

### A panel with code for each control

- Good, because each control can have its own form.
- Bad, because a new property needs a new control by hand, and nobody notices when it is missing.

### Finished themes

- Good, because every combination was looked at.
- Bad, because a visitor cannot find out which property does what.
