---
status: accepted
date: 2026-05-16
decision-makers: Jason
---

# 0002 - Controls follow WCAG 2.2 AA and the ARIA patterns, native HTML first

## Context and Problem Statement

The site has menus, tabs, sliders, dialogs and a form. Which rules decide how a control behaves with a keyboard, a screen reader and a finger?

## Decision Drivers

- A person who hires a front-end engineer may test the site with a keyboard.
- HTML has some of these controls already.

## Considered Options

- The [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) word for word
- The guide, with a native element wherever HTML has one
- No named rules

## Decision Outcome

Chosen option: "The guide, with a native element wherever HTML has one", because a native element brings its role, its keys and its focus with it. ARIA on top of it says the same thing twice.

The rules:

- Meet [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA on every page, Labs included.
- Find the pattern of a control in the guide first.
- If a native element covers the pattern, use it. For example, use `<details>` for a disclosure and `<dialog>` for a dialog.
- If no native element covers it, follow the guide for the role, the properties, the keys and the focus.
- Show a focus mark on everything that takes the focus.
- Stop or shorten each movement when the reader asks for reduced motion.

### Consequences

- Good, because a control needs little script.
- Good, because a review has something to compare with.
- Bad, because native controls are harder to style.

### Confirmation

`pnpm record:accessibility` writes nothing and stops when it finds a violation. A person must also use each new control with a keyboard and a screen reader.
