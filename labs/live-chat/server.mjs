import http from "node:http";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { LIMITS, Room, allowance, newRoomId, readFrame } from "./room.mjs";

export const PORT = 3000;
export const CAPS = { connections: 200, connectionsPerAddress: 24, rooms: 60, roomsPerAddress: 8, frameBytes: 2048, unsentBytes: 524_288 };

export const BEAT = 15_000;
const JOIN_WITHIN = 5_000;
const CLOSED_ON_PURPOSE = [1000, 1001, 1005];

const count = (values, wanted) => [...values].filter((value) => value === wanted).length;

export function serveLiveChat(server, { slot, stopsAt, allowsOrigin, addressOf }) {
  const rooms = new Map();
  const roomOpeners = new Map();
  const addresses = new Map();
  const sockets = new WebSocketServer({ noServer: true, maxPayload: CAPS.frameBytes, maxFragments: 16 });

  const endRoom = (room) => {
    room.end("over");
    rooms.delete(room.id);
    roomOpeners.delete(room.id);
  };

  const openRoom = (address, now) => {
    if (rooms.size >= CAPS.rooms || count(roomOpeners.values(), address) >= CAPS.roomsPerAddress) return undefined;
    const room = new Room(newRoomId(slot), Math.min(now + LIMITS.lifetime, stopsAt));
    rooms.set(room.id, room);
    roomOpeners.set(room.id, address);
    return room;
  };

  server.on("upgrade", (request, socket, head) => {
    const refuse = (status) => socket.end(`HTTP/1.1 ${status} ${http.STATUS_CODES[status]}\r\nConnection: close\r\n\r\n`, () => socket.destroy());
    socket.on("error", () => socket.destroy());
    if (!allowsOrigin(request)) return refuse(403);
    if (sockets.clients.size >= CAPS.connections) return refuse(503);
    if (count(addresses.values(), addressOf(request)) >= CAPS.connectionsPerAddress) return refuse(429);
    sockets.handleUpgrade(request, socket, head, (client) => meet(client, addressOf(request)));
  });

  function meet(client, address) {
    let room;
    let token;
    const mayWrite = allowance(30, 10, Date.now());
    const send = (frame) => {
      if (client.bufferedAmount > CAPS.unsentBytes) client.terminate();
      else if (client.readyState === client.OPEN) client.send(JSON.stringify(frame));
      if (frame.type === "ended") client.close(4000, frame.reason);
    };
    const end = (reason) => send({ type: "ended", reason });
    const joinInTime = setTimeout(end, JOIN_WITHIN, "bad-frame");

    addresses.set(client, address);
    client.isAlive = true;
    for (const signal of ["ping", "pong"])
      client.on(signal, () => {
        client.isAlive = true;
        if (!mayWrite(Date.now())) client.terminate();
      });
    client.on("error", () => client.terminate());
    client.on("close", (code) => {
      clearTimeout(joinInTime);
      addresses.delete(client);
      room?.leave(token, send, { forGood: CLOSED_ON_PURPOSE.includes(code) }, Date.now());
    });

    client.on("message", (data, isBinary) => {
      const now = Date.now();
      if (client.readyState !== client.OPEN) return;
      if (!mayWrite(now)) return end("too-fast");
      const frame = isBinary ? undefined : readFrame(data.toString());
      if (!frame || (frame.type === "join") === Boolean(room)) return end("bad-frame");
      if (frame.type === "say") return room.say(token, frame, now);
      if (frame.type === "typing") return room.typing(token);

      const found = frame.room ? rooms.get(frame.room) : openRoom(address, now);
      if (!found) return end(frame.room ? "over" : "busy");
      const { token: seat, refused } = found.join(frame, send, now);
      if (refused) return end(refused);
      clearTimeout(joinInTime);
      room = found;
      token = seat;
    });
  }

  const beat = setInterval(() => {
    for (const client of sockets.clients) {
      if (!client.isAlive) {
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
      if (client.readyState === client.OPEN) client.send('{"type":"beat"}');
    }
  }, BEAT);

  const tidy = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      room.forgetOld(now);
      if (now >= room.endsAt || room.isEmpty) endRoom(room);
    }
  }, 1000);

  return () => {
    clearInterval(beat);
    clearInterval(tidy);
    for (const client of sockets.clients) client.terminate();
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { SLOT, STOPS_AT, ORIGINS } = process.env;
  const origins = ORIGINS.split(" ");
  const server = http.createServer((_, response) => response.end("ready"));
  serveLiveChat(server, {
    slot: SLOT,
    stopsAt: Number(STOPS_AT),
    allowsOrigin: ({ headers }) => origins.includes(headers.origin),
    addressOf: ({ headers }) => headers["x-vercel-forwarded-for"],
  });
  server.listen(PORT);
}
