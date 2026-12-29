# Working in this repository

- Read `README.md` first, then the record in `docs/adr/` that covers what you change.
- The words of the site are in `src/content/`, and the words of an exhibit in its folder. Type no word into a component of the site.
- A value of the design is a token in `src/styles/thejase/tokens.css`. The color and typeface of a company are in `src/site/brands.ts`.
- An exhibit shares nothing with the site or with another company.
- Run `pnpm check` and `pnpm test` before a commit, and `pnpm test:browser` after a change to a page.
- Never press a mail link and never send a real form in a test.
- Skills for agents are in `.rulesync/skills/`. Edit them there. Run `npx -y rulesync@50.0.0 install` and then `npx -y rulesync@50.0.0 generate` to write them to `.claude/skills/` and `.agents/skills/`, which git ignores. Sources that only you need go into `rulesync.local.jsonc`, which git ignores too.
