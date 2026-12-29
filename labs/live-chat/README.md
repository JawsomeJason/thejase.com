# Live chat lab

A page where two people chat through one server, and each window recovers from a connection that drops for less than two minutes. Everything it needs is in this folder. It imports nothing from the site around it.

## Run it

```bash
node labs/live-chat/local.mjs
```

It prints an address for this computer and one for each network the computer is on. Open one of those on a phone or another computer. No build is needed. To change the port, set `PORT`.

## Test it

```bash
node --test labs/live-chat/room.test.mjs labs/live-chat/windows.test.mjs
```

`room.test.mjs` checks the order, duplicates and reconnecting. `windows.test.mjs` opens separate windows in Chromium, Firefox and WebKit. To run it on a deployed page, set `PAGE` to the address of the page. For a protected Vercel preview, also set `VERCEL_OIDC_TOKEN`, which `vercel env pull` gives you.

## Files

| File | What it does |
| --- | --- |
| `page.html` | The whole page, with its styles and script |
| `room.mjs` | The rules of a room, with no network code |
| `server.mjs` | The WebSocket server and its limits |
| `start.mjs` | The function that finds or starts the room server on Vercel |
| `local.mjs` | The page and the room server on this computer |

## Move it to another site

1. Copy this folder.
2. Serve `page.html` at `/labs/live-chat/`. For another address, change the canonical link in `page.html` and `PAGE` in `local.mjs`.
3. Answer `GET /api/live-chat` on the same origin with `GET` from `start.mjs`. It takes a `Request` and returns a `Response`. On Vercel, the file `api/live-chat.mjs` does this with any framework:

   ```js
   export { GET } from "../labs/live-chat/start.mjs";

   export const config = { maxDuration: 20 };
   ```

4. Install `ws` and `@vercel/sandbox`. The browser test also needs `playwright`.
5. Set `"fluid": true` in `vercel.json`, unless the project already uses Fluid compute.
6. If the domain is not `thejase.com`, change the production origins in `start.mjs`.

The page links to `/`. It expects nothing else from the site.

## Hosting

`start.mjs` runs the room server in a Vercel Sandbox and tells the browser its address. The browser then connects to the sandbox itself. To host it elsewhere, run `server.mjs` on any machine that keeps one Node process alive, and answer `/api/live-chat` with `{ "url": "wss://..." }`.

- One sandbox serves every room that starts in the same 15 minutes. It stops 15 minutes after that, when its last room has ended. A room lives in the memory of one process, so two servers never hold parts of it.
- The Hobby plan includes 420 GB-hours of sandbox memory, 5 hours of CPU, 20 GB of traffic and 5,000 starts a month. A sandbox has 2 GB and runs for 15 to 30 minutes, so the memory lasts for 420 to 840 starts.
- When an allowance runs out, Vercel starts no more sandboxes and charges nothing. The page then says that the live part is unavailable. The rest of the site does not use the sandbox.
- `/api/live-chat` shares the site's allowance of functions. An answer is cached for 10 seconds. A call that avoids the cache used about 10 ms of CPU in December 2026, so the plan's million requests run out before its 4 hours of CPU.
- The limits on people, messages, rooms and connections are `LIMITS` in `room.mjs` and `CAPS` in `server.mjs`.
