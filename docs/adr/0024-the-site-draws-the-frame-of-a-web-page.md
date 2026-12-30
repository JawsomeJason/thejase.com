---
status: proposed
date: 2026-12-30
decision-makers: Jason
---

# 0024 - The site draws the frame of a web page, and not the exhibit

## Context and Problem Statement

Four exhibits drew a browser of their own, in the style of an old Mac. The other web pages had no browser. Who draws the frame of a web page on a company page?

## Decision Drivers

- All companies have the same frame.
- A visitor can tell the frame of this site from the old website in it.
- A control that does nothing is not shown.

## Considered Options

- The exhibit draws the frame and keeps the history
- The site draws the frame, and the exhibit keeps the history
- The site draws the frame and keeps the history

## Decision Outcome

Chosen option: "The site draws the frame and keeps the history", because then only one place knows how back, forward and the address work.

The rules:

- Each exhibit on a company page has the bar, in the color above it.
- An exhibit that shows a web page exports its `address`. Any other exhibit exports its `name`, and the bar says the name in the place of the address.
- Each exhibit exports its `date`, and the build stops without it. The date is a month and a year, or a year alone when the month is not known. The value `job` stands for the years of the work, when the year is not known.
- The bar says the date, and the caption does not say it again.
- An exhibit with several pages sets `host.pages`. `src/scripts/address-bar.js` describes what is in it.
- The exhibit sends the event `open` to go to a page.
- The two arrows show only when one of them leads to a page. An arrow that leads nowhere is hidden.
- An exhibit draws no browser.

### Consequences

- Good, because a change of the frame is a change in one file.
- Good, because the old websites contain only their own interface.
- Bad, because an exhibit with several pages now needs the site to go from page to page. Record 0016 says that an exhibit stands alone.
- Bad, because the bar takes 34 px of the height of a window without tabs.

### Confirmation

This test passes. It fails when an exhibit draws a browser, or when an exhibit has no bar or no date.

```sh
node --test scripts/address-bar-in-browser.test.mjs
```
