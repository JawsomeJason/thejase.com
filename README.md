# Jason Featheringham's website

The source of [thejase.com](https://thejase.com/), a static site built with [Astro](https://astro.build/). The home page is a wall of companies and brands. Each tile grows into a page with working parts of the products I worked on there.

To read the code, start with `src/pages/index.astro` and `src/wall/`, which cuts the tiles, or with one exhibit, such as `src/exhibits/pagerduty/schedule/`. [docs/adr/](docs/adr/) has the reasons for the larger decisions.

## Run it

You need [Node.js](https://nodejs.org/en/) in the version of `.nvmrc`, and [pnpm](https://pnpm.io/).

```bash
pnpm install --frozen-lockfile
pnpm dev            # the site with live changes, and the pages of src/dev/, which no build has
pnpm build          # check the tokens, the names and the facts, then build into dist/
pnpm check          # types, tokens, names, facts, a build, and the HTML, links, margins, pictures and rules for a state of every built page
pnpm test           # the quick tests
pnpm test:browser   # the pages in Chromium, WebKit and Firefox
pnpm design:md      # makes DESIGN.md again after a change of a token or of its words
pnpm figma:file     # makes the Figma file of the design system again after a change of a token, on a Mac
pnpm guard          # what a push needs, see below
```

The browser tests need `pnpm exec playwright install` once.

## Before a push

```sh
git config core.hooksPath .githooks   # once: then every push runs the guard, and a red one stops
pnpm guard                            # the check, the quick tests, and the browser tests that your changes need
pnpm guard --release                  # everything once, for a commit that goes to master
pnpm guard --verify <commit>          # says whether a release run was green for exactly that commit
```

`scripts/guard-rules.mjs` says which change needs which browser tests. A file that no rule knows gets all of them. The guard runs in a folder of its own, one at a time on a computer, and with fewer browsers when the computer is busy. A test that fails runs again alone. It counts as green when two of three such runs are green, and the record names it. The records are in `~/.local/state/site-guard/`.

Before `master` moves, `pnpm guard --verify` has to know the full commit.

## Where things are

| Address | Source |
| --- | --- |
| `/` | `src/pages/index.astro`, `src/wall/`, `src/components/wall/`, `src/components/table/` |
| `/<company>/` | `src/pages/[company].astro`, `src/components/company/`, `src/exhibits/<company>/` |
| `/contact/`, and the last tile of the wall | `src/components/ContactForm.astro`, `src/scripts/contact.js` in the browser, `api/contact.ts` on the server, `src/site/contact.ts` for both |
| `/resume/`, `/resume.pdf` | `src/content/resume.md`, `src/pages/resume.astro`, `public/resume.pdf` |
| `/labs/`, `/labs/thermostat/` and the other small things | `src/small-things/`, `src/components/table/`, `src/pages/labs/` |
| `/labs/live-chat/`, which `/labs/` does not show | `labs/live-chat/`, `src/pages/labs/live-chat/index.astro` |
| The controls behind the small sign in the footer | `src/site/controls.ts` lists what a visitor may change, `src/content/controls.json` has the words, `src/components/ControlPanel.astro` and `src/scripts/look.js` do the rest |
| `/design-system/` | `src/pages/design-system/`, `src/design-system/`, `src/content/design-system/`, `src/components/design-system/` |
| `/design-system/tokens.json`, `/design-system/thejase-design-system.fig` | `scripts/design-tokens.mjs` makes the first one from the CSS in each build. `scripts/make-figma-file.mjs` makes the second one, and it is committed |
| `/design-system/DESIGN.md` | `DESIGN.md`, which `scripts/design-md.mjs` makes from the tokens and `scripts/design-md/template.md` |
| `/resume-lcars/` | The resume in my LCARS design: `src/content/resume-lcars.ts`, `src/pages/resume-lcars.astro`. Its measures are in `src/styles/lcars.css`, and the small LCARS panel uses the same |

- `src/content/` has the words of the site. The words inside an exhibit are in its own folder. `src/site/` turns the words into pages.
- `src/site/inline.ts` lists the scripts that each page carries in its head.
- `src/styles/thejase/tokens.css` has the values of the design, and `src/site/brands.ts` the color and typeface of each company. A component keeps its styles in its own file.
- [CONTEXT.md](CONTEXT.md) defines the words this project uses. [docs/adr/](docs/adr/) says why things are the way they are.

## Add a company

1. Add its words to `src/content/deck.json`: under `companies`, `meta` and, for its place in the order, `brands`. It goes before `food-network`, because the TV networks are all that stand from there on.
2. Add its color and typeface to `src/site/brands.ts`, and its logo to `src/assets/logos/<company>.svg`.
3. Give its tile a place in `src/wall/places.ts`, in `PLACES` for a wide window and in `PHONE_ROWS` for a phone. The shapes of the neighbors follow by themselves. If its logo then stands in a cut corner, move it in `WAYS` in `src/wall/ways.ts`.
4. Give its page a layout in `src/site/layout.ts`.
5. Put its home page into `src/exhibits/<company>/home-page/`, and each other exhibit into a folder named after its project in `deck.json`. [Record 0016](docs/adr/0016-each-exhibit-stands-alone.md) has the rules. In an exhibit, a link that leads nowhere has no `href`, and a control that never works has `inert`. A press on either shows an outline around what does work.

`pnpm check` stops when a company has no page, or an exhibit has no company.

## Add a small thing

1. Write it as one file, `src/small-things/code/<slug>.html`: the markup, then one `<style>`, then one `<script type="module">` if it needs any. This file is what people copy, so it runs alone in an empty page and asks no address for anything. Only the weather card asks the weather service, after somebody opens it. The two to four values that somebody wants to change stand first, each with a comment. Code that several things need is in `src/small-things/shared/`. A line `// shared: drag.js` in the script puts it in, also in the code that people copy.
2. Add a line for it to `THINGS` in `src/small-things/things.ts`, with its size on the table, and its name and what it does to `src/content/labels.json` under `table`. That makes its page, its place in the list and its pen. Why it was made and what was found out stands under `notes`. A page does not move before somebody touches it.
   A thing for React sets `copiesReact`. Then people copy `src/small-things/react/<slug>.tsx`, and `code/<slug>.html` is what they play with.
3. To put it on the table, which is the same on the home page and in Labs, add it to `ON_THE_TABLE` in `things.ts`, import its style and script in `src/components/table/Thing.astro`, and set its size in `Table.astro`. The table shows the same file that people copy. The sticker cuts itself round a rectangle. For another shape, give `--_radius` or an `--_outline`, as `Frame.astro` does. What the thing does when the light meets it stands in `ANSWERS` in `src/scripts/table/table.js`.
4. Say how it is used in `scripts/small-things.test.mjs`. The test copies the code from the page and uses it in an empty one.

## The contact form

`api/contact.ts` mails the form through [Resend](https://resend.com/). It needs `RESEND_API_KEY`, `CONTACT_TO` and `CONTACT_FROM` in Vercel. Without them the form says that the message was not sent.

`api/weather.ts` gives the weather card the forecast of Chicago before anybody touches it. It needs no key and takes no question. Vercel keeps the answer for 30 minutes, so each of its regions asks at most 48 times a day. With 10,000 views a month from five regions, that is this much of the [free plan](https://vercel.com/docs/plans/hobby), read on 29 December 2026:

| | At most, in a month | Free in a month |
| --- | --- | --- |
| Function calls | 7,200 | 1,000,000 |
| Active CPU | 1 minute | 4 hours |
| Memory | 4 GB-hours | 360 GB-hours |
| Data to readers | 10 MB | 100 GB |

## The resume

`src/content/resume.md` says which dates and which role are right for a job. `pnpm check` stops when a company page or the LCARS resume says something else, and it warns about another figure.

After a change in `src/content/resume.md`, print the PDF again: `RESUME_EMAIL=... pnpm resume:pdf`. A test fails when the words changed and the PDF did not.

The picture of a shared link, `public/share.jpg`, is drawn from the home page. After a change of the wall’s words, colors, logos or places, draw it again: `pnpm share:picture`. `pnpm check` fails until you do.

## The skills for agents

`.rulesync/skills/` has the skills that coding agents use here, and `rulesync.jsonc` names the ones that come from elsewhere. These two commands write them where your agent looks for them:

```bash
npx -y rulesync@50.0.0 install
npx -y rulesync@50.0.0 generate
```

## License

- The site is not open source. All rights are reserved for its code, words and design, apart from the folders below.
- The small things are under the [MIT license](LICENSE): `src/components/table/`, `src/scripts/table/`, `src/small-things/`, `labs/live-chat/` and `src/styles/lcars.css`. The films, pictures and sounds in them are not. If you copy a component, bring your own.
- The names, logos and product designs in `src/exhibits/` and `src/assets/logos/` belong to their companies. They are here to show work I did, and no license for them is given.
- Fonts, icons, photos and footage keep the licenses of their makers, see [THIRD-PARTY.md](THIRD-PARTY.md).
