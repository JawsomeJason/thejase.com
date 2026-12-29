---
status: accepted
date: 2026-12-27
decision-makers: Jason
---

# 0018 - A custom property says who owns it, and each value stands once

## Context and Problem Statement

The site and its exhibits use many custom properties. How does a reader know what a name means, who sets it and where it may be used?

## Decision Drivers

- A value of the design stands once.
- Many developers know the names of Tailwind.
- A custom property passes through a shadow root. A plain `--color-text` of the site reaches into each exhibit.

## Considered Options

- Plain names, such as `--side` and `--ink`
- A prefix for each owner, with the vocabulary of Tailwind
- Names after the look, such as `--color-ink`

## Decision Outcome

Chosen option: "A prefix for each owner, with the vocabulary of Tailwind", because the prefix shows the owner, and a developer knows the rest of the name already.

| Name | Owner | Where it is set |
| --- | --- | --- |
| `--thejase-{kind}-{value}` | The site | `src/styles/thejase/tokens.css`, and layer `brand` for a company |
| `--{company}-{kind}-{value}` | An exhibit | The exhibit |
| `--_name` | One component | The component |

The kinds are the [theme variables of Tailwind](https://tailwindcss.com/docs/theme): color, font, text, font-weight, leading, tracking, spacing, radius, shadow, ease, container and aspect. Tailwind has no word for some things. Those have one plain word: duration, size, line, focus, stroke, opacity and z. Tailwind is not installed.

The rules:

- A token says what a value is for. `--thejase-color-text` is a token. A token such as `--thejase-color-green-600` exists only if something needs it.
- `--thejase-color-brand` is the color of a company. `--thejase-color-on-brand` is the text and the lines on it.
- A component uses a token when a token has the value.
- What stands three times becomes one component, one function or one token. Two times can be chance.
- An exhibit shares nothing with the site, as [0016](0016-each-exhibit-stands-alone.md) says. Two values cross on purpose: `--thejase-font-brand` and `--thejase-turn`.

The trap: two parts once used the name `--side`. One part registered it as a number. The margin of the page was a length, so it became 0, and no tool reported it.

### Consequences

- Good, because a reader sees the owner of a value in its name.
- Good, because a value of the site cannot reach an exhibit by accident.
- Bad, because the names are long.

### Confirmation

`node scripts/check-names.mjs` fails when a name has no owner, when a token does not exist, when a component repeats the color of a token, and when a registered property gets a value of another type. `pnpm check` runs it.

The check lists the exhibits that still have older names. It does not fail for them.

## More Information

[0014](0014-one-order-of-cascade-layers.md) has the layers. The page `/resume-lcars/` has names of its own.
