# Jason Featheringham's website

The source of [thejase.com](https://thejase.com/), a static site built with [Astro](https://astro.build/). 

[docs/adr/](docs/adr/) has the reasons for the larger decisions.

## Run it

You need [Node.js](https://nodejs.org/en/) in the version of `.nvmrc`, and [pnpm](https://pnpm.io/).

```bash
pnpm install --frozen-lockfile
pnpm dev            # the site with live changes
pnpm build          # check the tokens and the names, then build into dist/
pnpm check          # types, tokens, names, a build, and the HTML, and links of every built page
pnpm test           # the quick tests
pnpm test:browser   # the pages in Chromium, WebKit and Firefox
```

The browser tests need `pnpm exec playwright install` once. To run `pnpm check` before every push, run `git config core.hooksPath .githooks` once.

## Where things are

| Address | Source |
| --- | --- |
| `/` | `src/pages/index.astro` |
| `/contact/` | `src/components/ContactForm.astro`, `src/scripts/contact.js` in the browser, `api/contact.ts` on the server, `src/site/contact.ts` for both |

- `src/content/` has the words of the site. `src/site/` turns the words into pages.
- `src/site/inline.ts` lists the scripts that each page carries in its head.
- `src/styles/thejase/tokens.css` has the values of the design. A component keeps its styles in its own file.
- [CONTEXT.md](CONTEXT.md) defines the words this project uses. [docs/adr/](docs/adr/) says why things are the way they are.

## The contact form

`api/contact.ts` mails the form through [Resend](https://resend.com/). It needs `RESEND_API_KEY`, `CONTACT_TO` and `CONTACT_FROM` in Vercel. Without them the form says that the message was not sent.

## License

- The site is not open source. All rights are reserved for its code, words and design.
- The names, logos and product designs in `src/exhibits/` and `src/assets/logos/` belong to their companies. They are here to show work I did, and no license for them is given.
- Fonts, icons, photos and footage keep the licenses of their makers, see [THIRD-PARTY.md](THIRD-PARTY.md).
