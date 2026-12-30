---
status: proposed
date: 2026-12-29
decision-makers: Jason Featheringham
---

# 0023 - Our own function gives the weather card its first forecast

## Context and Problem Statement

The weather card shows the real forecast of the National Weather Service. If the card waits for a press, a reader first sees a card without weather. If the browser asks the service itself, the service gets the address of each reader who only looks. A new connection to another host also takes time.

## Decision Drivers

- The card shows real weather at once, without a sign that it waits.
- The service learns nothing about a reader who only looks.
- The site stays in the free plan of Vercel.
- The file that people copy still works alone.

## Considered Options

- Our own function for the first place, and the browser for a town that somebody types
- The browser asks the service when the page opens
- The card asks nobody until somebody opens it
- Our own function for every place

## Decision Outcome

Chosen option: "Our own function for the first place, and the browser for a town that somebody types", because the card is full at once, and the service gets no address of a reader who only looks.

`api/weather.ts` knows one place. It takes no question, so nobody can use it to ask the service. Vercel keeps the answer for 30 minutes. After that, a reader gets the old answer once more while Vercel asks again, for at most three hours.

### Consequences

- Good, because the first temperature stands after about 0.3 s, and it took up to 3 s in Chromium.
- Good, because the service gets a few requests in an hour from us, however many readers come.
- Bad, because the first forecast can be three and a half hours old on a quiet day. The card drops the hours that are over.
- Bad, because the site now has one more function that can fail. Then the card says "No answer right now", and it asks the service itself when somebody opens it.
- Neutral, because the service gets the address of a reader who types a town. The page of the card says so.

### Confirmation

The first test asks the function with saved answers and with a service that fails. The second test opens the pages and fails if a browser asks the service before somebody types a town.

```sh
node --test scripts/weather-function.test.mjs
pnpm build && node --test scripts/table-in-browser.test.mjs
```
