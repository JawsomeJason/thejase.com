import { readFileSync } from "node:fs";
import http from "node:http";
import { networkInterfaces } from "node:os";
import { serveLiveChat } from "./server.mjs";

const PORT = Number(process.env.PORT ?? 4321);
const PAGE = "/labs/live-chat/";

const server = http.createServer((request, response) => {
  const [pathname] = request.url.split("?");
  if (pathname === "/api/live-chat") {
    response.setHeader("content-type", "application/json");
    return response.end(JSON.stringify({ url: `ws://${request.headers.host}` }));
  }
  if (pathname !== PAGE) return response.writeHead(302, { location: PAGE }).end();
  response.setHeader("content-type", "text/html");
  response.end(readFileSync(new URL("page.html", import.meta.url)));
});

serveLiveChat(server, {
  slot: "local",
  stopsAt: Infinity,
  allowsOrigin: ({ headers }) => headers.origin === `http://${headers.host}`,
  addressOf: ({ socket }) => socket.remoteAddress,
});

server.listen(PORT, () => {
  const addresses = Object.values(networkInterfaces()).flat().filter(({ family, internal }) => family === "IPv4" && !internal).map(({ address }) => address);
  for (const host of ["localhost", ...addresses]) console.log(`http://${host}:${server.address().port}${PAGE}`);
  console.log("\nPress Control+C to stop.");
});
