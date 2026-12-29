import { randomBytes } from "node:crypto";

const MINUTE = 60_000;

export const LIMITS = {
  text: 280,
  people: 4,
  seats: 12,
  messages: 300,
  lifetime: 15 * MINUTE,
  holdsSeat: 2 * MINUTE,
  keepsMessages: 3 * MINUTE,
  burst: 10,
  perSecond: 1,
};

const NAMES = ["Ana", "Ben", "Cleo", "Dev"];
const MESSAGE_ID = /^[\w-]{1,36}$/;
const secret = () => randomBytes(16).toString("base64url");

export function allowance(burst, perSecond, now) {
  let left = burst;
  let checked = now;
  return (at) => {
    left = Math.min(burst, left + ((at - checked) / 1000) * perSecond);
    checked = at;
    if (left < 1) return false;
    left -= 1;
    return true;
  };
}

export class Room {
  #seats = new Map();
  #joined = 0;
  #seq = 0;
  #messages = [];

  constructor(id, endsAt) {
    this.id = id;
    this.endsAt = endsAt;
  }

  get people() {
    return [...this.#seats.values()].filter(({ send }) => send).map(({ name }) => name);
  }

  get isEmpty() {
    return this.#seats.size === 0;
  }

  join({ seat: token, after }, send, now) {
    if (now >= this.endsAt) return { refused: "over" };
    this.forgetOld(now);
    let seat = this.#seats.get(token);
    if (token && !seat) return { refused: "away-too-long" };
    if (!seat?.send && this.people.length >= LIMITS.people) return { refused: "full" };
    if (!seat) {
      if (this.#seats.size >= LIMITS.seats) return { refused: "full" };
      token = secret();
      seat = { since: this.#seq, name: NAMES[this.#joined++] ?? `Guest ${this.#joined}`, sent: new Map(), maySay: allowance(LIMITS.burst, LIMITS.perSecond, now) };
      this.#seats.set(token, seat);
    }
    after = Math.max(after ?? 0, seat.since);
    seat.send?.({ type: "ended", reason: "elsewhere" });
    seat.send = send;
    send({
      type: "joined",
      room: this.id,
      seat: token,
      name: seat.name,
      after,
      endsIn: this.endsAt - now,
      messages: this.#messages.filter(({ seq }) => seq > after).map(({ at, ...message }) => message),
    });
    this.#tellPeople();
    return { token };
  }

  say(token, { id, text, refuse }, now) {
    const seat = this.#seats.get(token);
    if (seat.sent.has(id)) return seat.send({ type: "message", seq: seat.sent.get(id), id, from: seat.name, text });
    const reason = refuse ? "asked" : !seat.maySay(now) ? "too-fast" : this.#seq >= LIMITS.messages ? "room-full" : undefined;
    if (reason) return seat.send({ type: "refused", id, reason });
    const message = { type: "message", seq: ++this.#seq, id, from: seat.name, text };
    seat.sent.set(id, message.seq);
    this.#messages.push({ ...message, at: now });
    this.#tell(message);
  }

  typing(token) {
    this.#tell({ type: "typing", from: this.#seats.get(token).name }, token);
  }

  leave(token, send, { forGood }, now) {
    const seat = this.#seats.get(token);
    if (seat?.send !== send) return;
    seat.send = undefined;
    seat.leftAt = now;
    if (forGood) this.#seats.delete(token);
    this.#tellPeople();
  }

  forgetOld(now) {
    for (const [token, { send, leftAt }] of this.#seats) if (!send && now - leftAt >= LIMITS.holdsSeat) this.#seats.delete(token);
    this.#messages = this.#messages.filter(({ at }) => now - at < LIMITS.keepsMessages);
  }

  end(reason) {
    this.#tell({ type: "ended", reason });
    this.#seats.clear();
    this.#messages = [];
  }

  #tell(frame, except) {
    for (const [token, { send }] of this.#seats) if (token !== except) send?.(frame);
  }

  #tellPeople() {
    this.#tell({ type: "people", people: this.people });
  }
}

export function readFrame(data) {
  let frame;
  try {
    frame = JSON.parse(data);
  } catch {
    return undefined;
  }
  const { type, room, seat, after, id, text, refuse } = frame ?? {};
  const isText = (value) => typeof value === "string";
  if (type === "typing") return { type };
  if (type === "join") {
    if (room === undefined && seat === undefined) return { type };
    if (!isText(room) || room.length > 64) return undefined;
    if (seat === undefined) return { type, room };
    return isText(seat) && seat.length <= 64 && Number.isSafeInteger(after) && after >= 0 ? { type, room, seat, after } : undefined;
  }
  if (type === "say" && isText(id) && MESSAGE_ID.test(id) && isText(text)) {
    const isReadable = text.trim() && text.length <= LIMITS.text && text.isWellFormed() && !/\p{Cc}/u.test(text);
    return isReadable ? { type, id, text, refuse: refuse === true } : undefined;
  }
  return undefined;
}

export const newRoomId = (slot) => `${slot}-${secret()}`;
