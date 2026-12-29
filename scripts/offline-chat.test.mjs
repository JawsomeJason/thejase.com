import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const file = readFileSync(new URL("../src/small-things/code/offline-chat.html", import.meta.url), "utf8");
const [, order] = file.match(/<script type="module">\n([\s\S]*?)\n {2}const FIRST/);
const RUNS = 1000;
const TRAVEL = 300;

function randomFrom(seed) {
  return (below) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) % below;
  };
}

function start() {
  let now = 0;
  const timers = [];
  const pass = (time) => {
    const until = now + time;
    for (;;) {
      const at = timers.findIndex((timer) => timer.at === Math.min(...timers.map((other) => other.at)) && timer.at <= until);
      if (at < 0) break;
      const [timer] = timers.splice(at, 1);
      now = timer.at;
      timer.run();
    }
    now = until;
  };
  const { Line, Person } = new Function("setTimeout", `${order}\nreturn { Line, Person };`)((run, after) => timers.push({ at: now + after, run }));
  const line = new Line(TRAVEL);
  const shown = {};
  const [ana, ben] = ["Ana", "Ben"].map((name) => new Person(name, line, ({ said, unsent }) => { shown[name] = { said: said.map(({ text }) => text), unsent: unsent.map(({ text }) => text) }; }));
  return { line, ana, ben, shown, pass };
}

test("what is written while the plug is out waits, then arrives on both sides", () => {
  const { line, ana, ben, shown, pass } = start();
  line.plug(false);
  ana.write("one");
  ana.write("two");
  ben.write("three");
  pass(10_000);
  assert.deepEqual(shown, { Ana: { said: [], unsent: ["one", "two"] }, Ben: { said: [], unsent: ["three"] } });
  line.plug(true);
  pass(10_000);
  assert.deepEqual(shown.Ana, { said: ["one", "three", "two"], unsent: [] });
  assert.deepEqual(shown.Ben, shown.Ana);
});

test("a message whose answer is lost with the plug is sent again and arrives once", () => {
  const { line, ana, shown, pass } = start();
  ana.write("one");
  pass(TRAVEL + 1);
  line.plug(false);
  pass(10_000);
  assert.deepEqual(shown, { Ana: { said: [], unsent: ["one"] }, Ben: { said: [], unsent: [] } }, "a message arrived without a connection");
  line.plug(true);
  pass(10_000);
  assert.deepEqual(shown, { Ana: { said: ["one"], unsent: [] }, Ben: { said: ["one"], unsent: [] } });
});

test(`nothing is lost, doubled or out of order in ${RUNS} random orders of writing and pulling`, () => {
  let pulls = 0;
  for (let seed = 1; seed <= RUNS; seed++) {
    const random = randomFrom(seed);
    const { line, ana, ben, shown, pass } = start();
    const written = { Ana: [], Ben: [] };
    for (let step = 0; step < 40; step++) {
      const what = random(4);
      if (what < 2) {
        const side = [ana, ben][what];
        const text = `${side.name} writes ${written[side.name].length + 1}`;
        written[side.name].push(text);
        side.write(text);
      } else if (what === 2) {
        line.plug(!line.isIn);
        pulls += 1;
      } else pass(random(3 * TRAVEL));

      for (const name of ["Ana", "Ben"]) {
        const sees = [...(shown[name]?.said ?? []), ...(shown[name]?.unsent ?? [])];
        assert.deepEqual(sees.filter((text) => text.startsWith(name)), written[name], `run ${seed}, step ${step}: ${name} does not see what ${name} wrote`);
      }
      const [short, long] = [shown.Ana?.said ?? [], shown.Ben?.said ?? []].sort((a, b) => a.length - b.length);
      assert.deepEqual(long.slice(0, short.length), short, `run ${seed}, step ${step}: the two sides disagree`);
    }
    line.plug(true);
    pass(1_000_000);
    if (!shown.Ana) continue;
    assert.deepEqual(shown.Ana, shown.Ben, `run ${seed}: the two sides end differently`);
    assert.deepEqual(shown.Ana.unsent, [], `run ${seed}: a message still waits`);
    assert.equal(shown.Ana.said.length, written.Ana.length + written.Ben.length, `run ${seed}: the number of messages is wrong`);
  }
  assert.ok(pulls > RUNS, "the plug hardly moved");
});
