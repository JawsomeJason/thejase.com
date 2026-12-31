---
status: proposed
date: 2026-12-27
decision-makers: Jason
---

# 0009 - Old sites are live HTML in declarative shadow roots, not pictures

## Context and Problem Statement

The site shows home pages of sites that Jason worked on, from earlier years. How does the site show them?

## Decision Drivers

- A page must be sharp at any size.
- A page can move.
- The styles of an old page must not change the styles of the new page.

## Considered Options

- Pictures of the pages
- Live HTML and CSS, in a declarative shadow root

## Decision Outcome

Chosen option: "Live HTML and CSS", because a picture of an old page is blurred on a sharp screen and cannot move. The shadow root keeps the styles and ids of the old page apart from the new page.

The rules:

- A page shows no name of a private person. A singer or a TV host keeps the name.
- Make the old page inert, so that it takes no focus.
- The window of an exhibit is the browser window of its site. Write each width rule of the site as a container query with the same number. Do not use a media query for a width, and do not zoom or scale the site to fit.

Support for [declarative shadow roots](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/template#shadowrootmode): Chrome 111, Edge 111, Firefox 123, Safari 16.4. The source is MDN browser-compat-data 8.1.14 of 2026-12-17, read on 2026-12-27.

### Consequences

- Good, because the old page is sharp and can move.
- Good, because the HTML needs no script to show.
- Bad, because each page needs work by hand.
- Bad, because `innerHTML` does not create a shadow root. A script must use `setHTMLUnsafe`.

### Confirmation

The command prints nothing.

```sh
grep -L 'shadowrootmode="open"' src/exhibits/*/home-page/markup.html
```

This command prints `windows: ok`. The script lists the exhibits from before the rule for windows.

```sh
node scripts/check-windows.mjs
```
