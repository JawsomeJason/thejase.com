---
status: proposed
date: 2026-12-30
decision-makers: The owner of the site
---

# 0026 - Speed is part of the design

## Context and Problem Statement

This site shows the work of a design engineer. A slow page or a move that jumps is a fault in that work, like a wrong color. Which lines does the site hold for speed, and which of them stop a release?

## Decision Drivers

- The details of a move between two pages must stay right. The owner of the site wants a guard for them, so that they do not drift.
- A reader sees no flash between two pages.
- A reader on a slow phone sees the main content soon.
- The effects of the design stay possible.
- A check gives the same answer for the same code. Otherwise people learn to ignore it.

## Considered Options

- Each missed number stops a release
- Faults in the code stop a release, and measured times and weights warn

## Decision Outcome

Chosen option: "Faults in the code stop a release, and measured times and weights warn", because a time changes with the computer that measures it. On 30 December 2026, `pnpm audit:page` gave 9.0 s and later 6.6 s for the same version of the home page. The weight of a build is stable, but it is only one cause of a slow page. The reader feels the time.

### Lines that stop a release

`pnpm guard --release` runs these tests. When a test fails, the guard repeats it alone, up to three times. The test counts as green when two of these repeats are green.

A commit goes to `master` only when `pnpm guard --verify <commit>` finds its green release run. This is a rule in the [README](../../README.md). No server enforces it.

In this record, a move is the animation between a tile and its page. The sun is the light that stands where the pointer is.

| What the reader feels | Line | Check in `scripts/` |
| --- | --- | --- |
| A tile becomes its page without a jump | The color, the logo and the picture of a tile start at most 1 px from their place. The color and the logo also end there, in both directions. | `move-in-browser.test.mjs` |
| The tile does not flash when the move starts or ends | At most 7 percent of the tile looks different | `move-in-browser.test.mjs` |
| The move stays smooth while the page works | The move changes only `transform`, `clip-path` and `opacity` | `move-in-browser.test.mjs` |
| The move has little to prepare | At most 14 parts of the page have a picture of their own | `move-in-browser.test.mjs` |
| No white between two pages in Chromium | The old page stays for at least 33 ms, which is two frames at 60 Hz | `move-in-browser.test.mjs` |
| No page stays white in WebKit | A press on a tile finds no page that was loaded ahead | `load-ahead-webkit-in-browser.test.mjs` |
| A company page opens fast in Chromium | The page loads before the press, while a mouse is on its tile | `load-ahead.test.mjs` |
| The home page does no work for the sun where a moving light does not fit | The sun stands still on a phone, with reduced motion or without a graphics card | `lamp-in-browser.test.mjs` |

- Most limits of a move are in `MOST` and `CHANGES` in `move-in-browser.test.mjs`. That test measures all tiles in Chromium, in one window of 1512 x 830 px.
- The list `SINKS` in the same test names the small parts that fade and have no place on the page.
- The two tests for pages that load ahead use one tile each.
- No test looks at the properties that change between two company pages.

`pnpm check` holds one more line for the home page. A release stops when a phone waits for a tile below its first window, or loads the pictures of such a tile at once. This is a fault in the code, not a weight.

### Lines that warn

These lines only warn. The goals for speed are `GOALS` in `scripts/audit/checks.mjs`. The lines for weight are in `scripts/page-weights.json`.

| What the reader feels | Line | Who measures it |
| --- | --- | --- |
| The main content is there | The largest paint comes within 1.5 s on a slow phone, and on the home page within 2.0 s | `pnpm audit:page` |
| Nothing moves while somebody reads | The layout shift is 0 | `pnpm audit:page` |
| The page does not get heavier | No kind of file, such as fonts, weighs over 5 percent more than when the line was set. 1 KB is always free. | `pnpm audit:page` for the home page, HGTV and the resume, and `pnpm check` for all pages |

- Both times are stricter than the 2.5 s that [web.dev calls good](https://web.dev/articles/lcp).
- The home page has 2.0 s because it shows the whole wall. Six rounds on the live site gave 1.61, 1.67, 1.69, 1.79, 1.82 and 1.85 s. All of them miss 1.5 s, and all of them hold 2.0 s. On 31 December 2026, the owner of the site set this line with the words "Yes, 2.0 s".
- The largest paint is the moment when the biggest text or picture of the first window appears. A layout shift is content that moves by itself.
- 1 KB is 1,024 bytes here, after compression.
- `pnpm audit:page` judges the largest paint without the time that the computer needs to open the connection, so that the number means the site. It prints both numbers.
- `pnpm check` and `pnpm audit:page` weigh only what a phone loads before somebody scrolls. A texture that only stands in the CSS does not count. `pnpm check` holds a page with a line in `loadedByPhone` to everything that the phone loads. The lines in `namedByPage` are older, so there it counts only the files that the page names.
- When a page has a good reason to get heavier, set its line again in the same commit, as `scripts/page-weights.mjs` says. For one kind of file on one page, write the line and its reason into `setByHand`. That line is exact, without the 5 percent.
- The HTML of the Clover page has a line of 125 KB, because it carries the picture of its first window. As a file of its own, the picture waited behind the fonts. On a test server with a slow phone, the first words came at 1.26 s in place of 1.49 s, and the picture at 1.40 s in place of 2.05 s.
- Each guard runs `pnpm check` and prints the weight lines that a page is over. No guard runs `pnpm audit:page`. A person starts it.

The home page and the resume hold the goal for the largest paint, and HGTV misses it. All three miss the goal of no layout shift. The speed check of `pnpm audit:page` measured the live site on 31 December 2026. Each time is the median of five runs, with the fastest and the slowest run:

| Page | Largest paint | With the connection | Layout shift | Weight |
| --- | --- | --- | --- | --- |
| Home page | 1.8 s (1.8 to 1.9) | 2.5 s | 0.004 | 1,490 KB |
| HGTV | 1.8 s (1.7 to 1.8) | 2.6 s | 0.004 | 898 KB |
| Resume | 1.1 s (1.1 to 1.2) | 1.9 s | 0.003 | 239 KB |

- A phone needs this time on the home page for the HTML, the styles and the picture of the paper. On a test server, no change that keeps the look brought it below 1.5 s.
- HGTV asks for the photo of the kitchen first, with a preload link. On a test server, this link saved 0.3 s.
- On the home page, the headline moves up twice, by 5 px and by 4 px, when its two fonts arrive. When the moves come close together, the audit adds them up to 0.008. This stays as it is, because the cures change how the headline looks while the page loads.

### Goals without a check

Nobody is warned when the site misses one of these. Do not say that the site holds them.

- A press shows its answer within 200 ms, the limit that [web.dev calls good](https://web.dev/articles/inp).
- No frame takes longer than 33 ms while somebody scrolls or moves the pointer. That is two frames at 60 Hz.

### When an effect costs time

The sun is the model. It is in `src/scripts/materials/sun.js`. Follow these steps for the next effect:

1. Build the still version first. It must be good enough to stay.
2. Start the effect after the `load` event, so that it does not delay the first paint.
3. Measure the page with the effect and without it, as the next section says.
4. If frames get longer than 33 ms only with the effect, draw it in another way. Use `transform`, `clip-path` or `opacity`, or one canvas. Do not change a `filter` in each frame.
5. If a kind of device is still too slow, keep the still version there. Let the script choose when the page loads.
6. If the computer that you develop on is still too slow, ship the still version to all readers.

One older effect does not follow step 4. The tile of Hunters Alley changes a `drop-shadow` filter while it follows the pointer, in `src/styles/materials/parallax.css`.

Use `will-change` only when a measurement shows a slow start. Set it shortly before the movement and remove it afterwards, because each layer uses graphics memory.

### How to measure

A run that measures speed starts only when the owner of the site calls for it. Without the call, `pnpm audit:page`, `scripts/lamp-cost.mjs` and the tests that judge a time refuse or skip. `scripts/speed-on-call.mjs` decides it for all of them, and its test fails when a new script measures a time without asking there.

To measure the largest paint, the layout shift and the weight, put the date of today and the words of the owner into the command:

```sh
SPEED_CALL="2027-01-01: measure the home page" pnpm audit:page https://thejase.com/
```

The command opens the page five times with an empty cache. It slows the network to Slow 4G and the processor nine times. The report gives the median, the fastest and the slowest run.

- To measure a version that is not live, run `pnpm build` and `pnpm preview`, and give the address that it prints. To compare two versions, build each in a checkout of its own, and give each preview its own port.
- Do not use the default time of Lighthouse. Lighthouse loads the page fast and [calculates the slow time](https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md).
- Measure over the protocol that the live site speaks, which is HTTP/2. `pnpm preview` speaks HTTP/1.1. There a page can look fast that is slow on the live site.
- A test server is no proof for the live site. Measure the live site when the owner calls for it. Say that a goal is reached only when the live site reaches it.
- Close other heavy programs first. If the fastest and the slowest run are far apart, measure again.
- Compare only numbers from the same command. Measure two versions in turns on the same computer, and run the command at least three times for each. Call one faster only when all its medians are below all medians of the other.
- For the work that the sun gives each frame, run `pnpm build` and then `node scripts/lamp-cost.mjs`, with `SPEED_CALL` as above. It moves the mouse over the home page and the keyboard, and it warns when one of them is over its line. A new query on `::before` or a selector without a class costs time on both pages.
- For frames, record the page in the **Performance** panel of the Chromium tools, with the processor slowed four times. Look at the page in WebKit and Firefox too. A shadow made with `filter` can be fast in one engine and slow in another.
- Measure a first visit. A second visit has the files in its cache.
- Before you trust a new check, plant the fault that it looks for. The check must fail.

### Consequences

- Good, because a busy computer seldom stops a release. A few tests have a time limit, and the repeats make a false alarm less likely.
- Good, because an effect has a known way onto the site.
- Bad, because the site can get slower without a red check. Somebody has to read the warnings and start the audit.
- Good, because a warning about weight means that a page changed.
- Bad, because nothing warns about a page that was already heavy when its line was set.

### Confirmation

The first command builds the site and runs four test files, which must pass. They fail when a move jumps, when the old page leaves too early, or when the sun moves on a phone. The second command proves that the audit still finds a planted layout shift and a planted heavy script. No test plants a slow paint.

```sh
pnpm exec astro build && node --test scripts/move-in-browser.test.mjs scripts/load-ahead.test.mjs scripts/load-ahead-webkit-in-browser.test.mjs scripts/lamp-in-browser.test.mjs
pnpm test:audit
```

## More Information

Nobody has tested the speed of the site with these:

- A real phone. The audit imitates one on a computer.
- Safari itself. The tests use the WebKit of Playwright.
- A screen reader.
- A slow computer that has a graphics card. It gets the moving sun.

Related records: [0001](0001-new-features-with-a-fallback.md) about features with a fallback, [0021](0021-labs-is-a-table-of-stickers.md) about shadows on the table, and [0022](0022-each-material-is-one-class.md) about the materials.
