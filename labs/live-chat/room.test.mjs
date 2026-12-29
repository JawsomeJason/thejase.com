import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LIMITS, Room, readFrame } from "./room.mjs";
import { BEAT } from "./server.mjs";

const page = readFileSync(new URL("page.html", import.meta.url), "utf8");
const inPage = (label, name) => {
  const [, code] = page.split(`//#region ${label}`)[1].match(/\n([\s\S]*?)\/\/#endregion/);
  return import(`data:text/javascript,${encodeURIComponent(`${code}\nexport default ${name};`)}`).then((module) => module.default);
};
const Thread = await inPage("The thread", "Thread");
const retryDelay = await inPage("Wait longer", "retryDelay");

function person(room, clock) {
  const thread = new Thread();
  const me = { thread, seat: undefined, ended: undefined, hears: true };
  const flush = () => {
    const message = me.send && thread.sendNext();
    if (message) room.say(me.seat, message, clock.now);
  };
  me.connect = () => {
    const send = (frame) => {
      if (me.send !== send || !me.hears) return;
      if (frame.type === "joined") {
        me.seat = frame.seat;
        me.name = thread.name = frame.name;
        thread.last = Math.max(thread.last, frame.after);
        frame.messages.forEach((message) => thread.receive(message));
      }
      if (frame.type === "message") thread.receive(frame);
      if (frame.type === "refused") thread.fail(frame.id, frame.reason);
    };
    me.send = send;
    const { refused } = room.join({ seat: me.seat, after: me.seat && thread.last }, send, clock.now);
    me.refused = refused;
    if (!refused) flush();
  };
  me.drop = (forGood = false) => {
    const { send } = me;
    me.send = undefined;
    thread.putBack();
    room.leave(me.seat, send, { forGood }, clock.now);
  };
  me.write = (text, refuse = false) => (thread.write(text, refuse), flush());
  me.flush = flush;
  me.reads = () => thread.confirmed.map(({ text }) => text);
  me.connect();
  return me;
}

const setUp = () => {
  const clock = { now: 0 };
  const room = new Room("room", LIMITS.lifetime);
  return { clock, room, ana: person(room, clock), ben: person(room, clock) };
};

test("both people read one order after a drop with messages written on both sides", () => {
  const { ana, ben } = setUp();
  ana.write("1");
  ana.drop();
  ana.write("waits 1");
  ana.write("waits 2");
  ben.write("missed");
  assert.deepEqual(ana.reads(), ["1"]);
  ana.connect();
  for (let sent = 0; sent < 2; sent++) ana.flush();
  assert.equal(ana.thread.unsent.length, 0);
  assert.deepEqual(ben.reads(), ["1", "missed", "waits 1", "waits 2"]);
  assert.deepEqual(ana.reads(), ben.reads());
});

test("a message that arrived is not added again when its receipt was lost", () => {
  const { ana, ben } = setUp();
  ana.hears = false;
  ana.write("once");
  ana.drop();
  ana.hears = true;
  ana.connect();
  assert.deepEqual(ana.reads(), ["once"]);
  assert.deepEqual(ben.reads(), ["once"]);
  assert.equal(ana.thread.unsent.length, 0);
});

test("sending an id again gets the same number back", () => {
  const { room, ana, ben } = setUp();
  const said = { id: "same", text: "hello" };
  room.say(ana.seat, said, 0);
  room.say(ana.seat, said, 0);
  room.forgetOld(LIMITS.keepsMessages);
  room.say(ana.seat, said, LIMITS.keepsMessages);
  assert.deepEqual(ben.reads(), ["hello"]);
});

test("an id belongs to its writer, so another person may use the same one", () => {
  const { room, ana, ben } = setUp();
  ana.hears = false;
  ana.write("mine");
  ana.hears = true;
  const [{ id }] = ana.thread.unsent;
  room.say(ben.seat, { id, text: "theirs" }, 0);
  assert.equal(ana.thread.unsent.length, 1, "someone else's message passed for a receipt");
  assert.deepEqual(ben.reads(), ["mine", "theirs"]);
});

test("a refused message stays with its writer until a retry, and is then added once", () => {
  const { ana, ben } = setUp();
  ana.write("try me", true);
  const [failed] = ana.thread.unsent;
  assert.deepEqual([failed.state, failed.reason, ben.reads()], ["failed", "asked", []]);
  ana.thread.retry(failed.id);
  ana.flush();
  assert.deepEqual(ben.reads(), ["try me"]);
});

test("whoever may take their seat back has missed nothing that was forgotten", () => {
  const { clock, room, ana, ben } = setUp();
  ana.drop();
  for (let i = 0; i < 100; i++) {
    clock.now += LIMITS.holdsSeat / 100 - 1;
    room.forgetOld(clock.now);
    ben.write(`${i}`);
  }
  assert.ok(LIMITS.keepsMessages > LIMITS.holdsSeat + 2 * BEAT, "a dead connection can go unnoticed for two beats");
  ana.connect();
  assert.deepEqual(ana.reads(), ben.reads());
  assert.equal(ana.reads().length, 100);
});

test("a seat is given up two minutes after a drop, and at once when the window closes", () => {
  const { clock, room, ana, ben } = setUp();
  ana.drop();
  assert.deepEqual(room.people, ["Ben"]);
  ben.drop(true);
  assert.equal(room.isEmpty, false);
  clock.now += LIMITS.holdsSeat;
  room.forgetOld(clock.now);
  assert.equal(room.isEmpty, true);
  ana.connect();
  assert.equal(ana.refused, "away-too-long");
});

test("reloading a window does not use up the room", () => {
  const { room, clock } = setUp();
  for (let i = 0; i < 3 * LIMITS.seats; i++) {
    const cleo = person(room, clock);
    assert.equal(cleo.refused, undefined);
    cleo.drop(true);
  }
  assert.deepEqual(room.people, ["Ana", "Ben"]);
});

test("someone new reads nothing from before they came", () => {
  const { room, clock, ana } = setUp();
  ana.write("before");
  const cleo = person(room, clock);
  ana.write("after");
  assert.deepEqual(cleo.reads(), ["after"]);
  cleo.drop();
  cleo.thread.last = 0;
  cleo.connect();
  assert.ok(!cleo.reads().includes("before"), "a made-up last number showed older messages");
});

test("a room refuses a fifth person, a late one and a rush of messages", () => {
  const { room, clock, ana } = setUp();
  person(room, clock);
  person(room, clock);
  assert.equal(person(room, clock).refused, "full");
  for (let i = 0; i <= LIMITS.burst; i++) ana.write(`${i}`);
  assert.equal(ana.thread.unsent[0].reason, "too-fast");
  ana.drop(true);
  clock.now = LIMITS.lifetime;
  assert.equal(person(room, clock).refused, "over");
});

test("each wait can be longer than the last, varies, and stops growing at 15 seconds", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 9].map((failures) => retryDelay(failures, 1)), [1000, 2000, 4000, 8000, 15_000, 15_000]);
  assert.equal(retryDelay(3, 0), 2000);
});

test("the page waits out two beats before it calls the server silent", () => {
  const [, silence] = page.match(/SILENCE = ([\d_]+)/);
  assert.ok(Number(silence.replaceAll("_", "")) > 2 * BEAT);
});

test("only a well-formed frame gets in, and markup is only text", () => {
  const say = (text, id = "a1") => readFrame(JSON.stringify({ type: "say", id, text }));
  assert.deepEqual(say("<img src=x onerror=alert(1)>"), { type: "say", id: "a1", text: "<img src=x onerror=alert(1)>", refuse: false });
  for (const bad of [say(""), say("  "), say("x".repeat(LIMITS.text + 1)), say("a\u0000b"), say("\ud800"), say(5), say("x", "no spaces"), say("x", "y".repeat(37))]) assert.equal(bad, undefined);
  for (const bad of ["", "{", "null", "[]", "7", '{"type":"admin"}', '{"type":"join","room":7}', '{"type":"join","seat":"x"}', '{"type":"join","room":"r","seat":"s","after":-1}'])
    assert.equal(readFrame(bad), undefined, bad);
});
