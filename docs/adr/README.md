# Decision records

A decision record tells why the site is the way it is. Each record holds one decision.

## When to write a record

Write a record when one of these is true:

- A reader of the code can ask "why like this?".
- The decision is expensive to turn back.

A record needs at least one other option that was really considered. If there was no other option, do not write a record.

## How to write a record

1. Copy [template.md](template.md) to `NNNN-short-title.md`. Use the next free number.
2. Fill in every section. "Pros and Cons of the Options" is optional.
3. Write a reason only if somebody gave it. If nobody gave one, ask.
4. In "Confirmation", give a command or a test that shows whether the decision still holds.
5. Add a row to the table below.

The template is [MADR 4.0.0](https://adr.github.io/madr/).

## How the status changes

```text
proposed --> accepted --> deprecated
    |           |
    |           +-------> superseded by ADR-NNNN
    +-------> rejected
```

- A new record starts as `proposed`.
- When the owner of the site approves the decision, change the status to `accepted`.
- When a new record replaces an old one, change only the status line of the old record.
- Do not rewrite an old record. It is history.

## Language

Write records in the style of [ASD-STE100 Simplified Technical English](https://www.asd-ste100.org/). These ten rules matter most. They are our own words, not the text of the standard.

1. Put one idea in one sentence.
2. Use at most 20 words in an instruction.
3. Use at most 25 words in a description.
4. Use the active voice. Say who does what.
5. Use the present tense. Use the past tense only for an event that is over.
6. Use one word for one thing. Do not change the word for variety.
7. Put the condition before the action.
8. Use at most three words in a noun cluster.
9. Write an instruction as a command.
10. Keep "a" and "the".

Use these words in records:

| Word | Meaning |
| --- | --- |
| company | One of the 15 companies and TV networks on the site |
| wall | The home page of tiles |
| tile | The block of one company on the wall |
| company page | The page of one company |
| exhibit | A working part of a company's product, on a page of our site |
| reader | A person who uses the site |

## Records

| Record | Decision | Status | Date |
| --- | --- | --- | --- |
| [0001](0001-new-features-with-a-fallback.md) | A feature may ship when Chrome has it, if the page works without it | accepted | 2026-05-15 |
| [0002](0002-accessible-controls.md) | Controls follow WCAG 2.2 AA and the ARIA patterns, native HTML first | accepted | 2026-05-16 |
| [0003](0003-wall-of-companies-and-a-page-per-company.md) | The home page is a wall of companies, and each company has a page | proposed | 2026-12-27 |
| [0004](0004-show-working-flows-not-only-pictures.md) | Show working flows, not only pictures | accepted | 2026-12-27 |
| [0005](0005-company-look-on-company-pages.md) | Each company page uses the colors, logo and headline face of its company | proposed | 2026-12-27 |
| [0006](0006-clip-path-shape-for-interlocked-tiles.md) | Tiles interlock with `clip-path: shape()`, not `border-shape` | proposed | 2026-12-27 |
| [0007](0007-ink-from-contrast-color.md) | The text color comes from `contrast-color()`, with a fallback | proposed | 2026-12-27 |
| [0008](0008-container-queries-inside-tiles.md) | The size of its box decides how an exhibit opens, not the size of the window | proposed | 2026-12-27 |
| [0009](0009-old-sites-as-html-in-shadow-roots.md) | Old sites are live HTML in declarative shadow roots, not pictures | proposed | 2026-12-27 |
| [0010](0010-only-media-that-needs-no-credit.md) | Use only footage, pictures and sound that need no credit | proposed | 2026-12-27 |
| [0011](0011-own-video-player.md) | The site has its own video player | proposed | 2026-12-27 |
| [0012](0012-film-sound.md) | A film starts muted, and the reader turns the sound on | proposed | 2026-12-27 |
| [0013](0013-astro-on-the-newest-stable-version.md) | The site uses Astro, on the newest stable version | accepted | 2026-12-27 |
| [0014](0014-one-order-of-cascade-layers.md) | The site uses one order of cascade layers | accepted | 2026-12-27 |
| [0015](0015-styles-in-the-file-they-belong-to.md) | A style stands in the file that it styles | accepted | 2026-12-27 |
| [0016](0016-each-exhibit-stands-alone.md) | Each exhibit stands alone in its folder and its shadow root | proposed | 2026-12-27 |
| [0017](0017-a-small-design-system-for-each-exhibit.md) | Each exhibit has a small design system of its own | accepted | 2026-12-27 |
| [0018](0018-names-of-custom-properties.md) | A custom property says who owns it, and each value stands once | accepted | 2026-12-27 |
| [0019](0019-lucide-icons.md) | Our own icons come from Lucide | accepted | 2026-12-27 |
| [0020](0020-a-small-thing-is-one-file.md) | A small thing is one file that runs alone | accepted | 2026-12-28 |
| [0021](0021-labs-is-a-table-of-stickers.md) | Labs is one table of small things, and each thing is a sticker | proposed | 2026-12-28 |
| [0022](0022-each-material-is-one-class.md) | Each material is one class with its options in custom properties | superseded by 0025 | 2026-12-29 |
| [0023](0023-our-own-function-for-the-first-forecast.md) | Our own function gives the weather card its first forecast | proposed | 2026-12-29 |
| [0024](0024-the-site-draws-the-frame-of-a-web-page.md) | The site draws the frame of a web page, and not the exhibit | proposed | 2026-12-30 |
| [0025](0025-a-class-says-what-a-property-says-how.md) | A class says what a thing is, and a registered property says how it looks | proposed | 2026-12-30 |
| [0026](0026-speed-is-part-of-the-design.md) | Speed is part of the design: faults in the code stop a release, and measured times and weights warn | proposed | 2026-12-30 |
| [0027](0027-a-visitor-can-change-the-look.md) | A visitor can change the look, and only with values from one list | proposed | 2026-12-30 |
