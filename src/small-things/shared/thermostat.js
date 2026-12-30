// The inside of a thermostat without its look: the limits, the keys, the throw, and a room that follows. It needs focus.js and spring.js.
const WORDS = { up: "Heating", down: "Cooling", still: "resting", room: "Room", degrees: "degrees" };
const PACE = 0.5; // steps that the room moves in a second. A real room needs some ten minutes for one.
const { language } = navigator;
const { region } = new Intl.Locale(language).maximize();
const scale = ["US", "BS", "BZ", "FM", "KY", "LR", "MH", "PW"].includes(region)
  ? { min: 58, max: 80, step: 1, value: 68 }
  : { min: 15, max: 26, step: 0.5, value: 20 };
const STEPS = (scale.max - scale.min) / scale.step;

const RUN = 500; // how far it coasts after a throw
const BRAKE = 48; // an arrow key stops a moving part within the distance it would cover in this many ms
const GIVE = 0.15; // how much it still moves past its end
const REACH = 3; // after so many steps past its end it stands still. A hand that turns back has it again at once
const KEYS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3 };
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (value, least, most) => Math.min(most, Math.max(least, value));

// `part` is what the hand moves, and `step` is how far for one step, in the measure of the part. 0 is the middle of the scale.
// `placeOf` gives the place of a pointer on the part, and `between` how far the part goes from one place to another.
// `draw` gets the places of the part and of the room for each picture.
function runThermostat({ thermostat, part, step, placeOf, between, draw }) {
  const input = thermostat.querySelector("input");
  Object.assign(input, scale);
  const END = (STEPS * step) / 2;
  const nearest = (at) => clamp(Math.round((at + END) / step) * step - END, -END, END);
  const placeFor = (value) => ((value - scale.min) / scale.step) * step - END;
  const valueAt = (at) => scale.min + Math.round((nearest(at) + END) / step) * scale.step;

  const set = { at: placeFor(scale.value), speed: 0 };
  const room = { at: set.at, speed: 0 };
  let goal = set.at;
  let throwing, held, isTelling;

  // A key asks for its goal at once, and a hand or a throw for the step that the part is at.
  const asked = () => (held || throwing ? set.at : goal);
  // The room is there when it reads the same as the target, so a small change does not switch the heating on.
  const wayToGo = () => Math.sign(nearest(asked()) - nearest(room.at));

  const show = () => {
    const roomAt = calm.matches ? nearest(room.at) : room.at;
    const far = set.at - roomAt;
    const value = valueAt(asked());
    const way = wayToGo();
    draw({
      at: set.at,
      light: [clamp(set.at, -END, END), roomAt].sort((a, b) => a - b),
      apart: clamp((Math.abs(far) / step - 0.5) * 2, 0, 1),
      isCooling: far < 0,
      text: valueAt(set.at).toLocaleString(language),
      doing: far < 0 ? WORDS.down : WORDS.up,
      roomText: `${WORDS.room} ${valueAt(room.at).toLocaleString(language)}°`,
    });
    const word = way ? (way < 0 ? WORDS.down : WORDS.up).toLowerCase() : WORDS.still;
    input.setAttribute("aria-valuetext", `${value.toLocaleString(language)} ${WORDS.degrees}, ${word}`);
    if (value === +input.value) return;
    input.value = value;
    isTelling = true;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    isTelling = false;
  };

  const warm = (ms) => {
    const to = nearest(set.at);
    const far = to - room.at;
    if (!room.speed && !wayToGo()) return false;
    if (Math.sign(far) !== Math.sign(room.speed)) room.speed = 0;
    // It gathers speed for about a second.
    room.speed += ((Math.sign(far) * PACE * step) / 1000 - room.speed) * (1 - Math.exp(-ms / 600));
    if (Math.abs(room.speed * ms) < Math.abs(far)) room.at += room.speed * ms;
    else Object.assign(room, { at: to, speed: 0 });
    return room.speed !== 0;
  };

  const start = loop((ms) => {
    // The heating waits for the hand, so a turn that goes too far and comes back does nothing.
    if (held) return false;
    let isMoving = true;
    if (throwing) {
      throwing.past = Math.min(throwing.time, throwing.past + ms);
      [set.at, set.speed] = throwing.stateAt(throwing.past);
      if (throwing.past === throwing.time) {
        goal = nearest(set.at);
        throwing = undefined;
      }
    } else isMoving = spring(set, goal, 1 / BRAKE, ms);
    const isWarming = !isMoving && warm(ms);
    show();
    return isMoving || isWarming;
  });

  const go = (to, isAtOnce = calm.matches) => {
    const wasStill = !throwing && set.at === goal && !room.speed;
    throwing = undefined;
    goal = clamp(to, -END, END);
    if (isAtOnce) Object.assign(set, { at: goal, speed: 0 });
    else if (wasStill) spring(set, goal, 1 / BRAKE, 16); // the first frame already shows a change
    show();
    start();
  };

  // Two kinds of friction: viscous slows a fast part, and dry friction brings it to a clean stop.
  const fling = (fast, began) => {
    const from = set.at;
    set.speed = fast;
    if (!fast || calm.matches) return go(nearest(from));
    const dry = (Math.sign(fast) * RUN * step) / 75000;
    const time = RUN * Math.log(1 + fast / dry);
    const far = fast * RUN - dry * time;
    const end = nearest(from + far);
    // Time and distance scale by the same factor, so it reaches the step without changing the speed it was released at.
    const fit = (end - from) / far;
    // A short throw goes to the step nearest to where it would stop anyway.
    if (Math.abs(far) <= step || fit <= 0) return go(end);
    throwing = {
      past: Math.max(0, performance.now() - began),
      time: fit * time,
      stateAt(past) {
        if (past === fit * time) return [end, 0];
        const left = Math.exp(-past / fit / RUN);
        return [from + fit * (fast + dry) * RUN * (1 - left) - dry * past, (fast + dry) * left - dry];
      },
    };
    start();
  };

  input.addEventListener("keydown", (event) => {
    const steps = KEYS[event.key];
    if (!steps || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (held) return;
    // Go to the next step that a moving part can still stop at. Skip one that is very near, or the key would seem to do nothing.
    const way = Math.sign(steps);
    const from = throwing ? set.at + way * Math.max(0, way * set.speed) * BRAKE : goal;
    const next = Math.ceil((way * from + END) / step + 0.2) * step - END;
    // A held key repeats faster than the spring can follow, and the part would go on moving after the key is up.
    go(way * (next + (Math.abs(steps) - 1) * step), calm.matches || event.repeat);
  });
  // Home, End and screen readers fire "input". If your script sets the value, dispatch "input" too.
  input.addEventListener("input", () => {
    if (!isTelling && !held) go(placeFor(+input.value));
  });

  part.addEventListener("pointerdown", (event) => {
    if (event.button || held) return;
    throwing = undefined;
    set.speed = 0;
    const { pointerId, timeStamp } = event;
    const end = clamp(set.at, -END, END);
    held = { pointerId, place: placeOf(event), hand: end + (set.at - end) / GIVE, trail: [[timeStamp, set.at]] };
    part.setPointerCapture(pointerId);
    part.classList.add("is-held");
    input.focus({ preventScroll: true });
    show();
  });
  // Without this, the default action of the press moves focus away again.
  part.addEventListener("mousedown", (event) => event.preventDefault());
  part.addEventListener("pointermove", (event) => {
    if (event.pointerId !== held?.pointerId) return;
    // One event can hold several coalesced moves. Without them, a busy page misses whole turns.
    const moves = event.getCoalescedEvents?.() ?? [];
    for (const move of moves.length ? moves : [event]) {
      const place = placeOf(move);
      held.hand = clamp(held.hand + between(held.place, place), -END - REACH * step, END + REACH * step);
      held.place = place;
      const end = clamp(held.hand, -END, END);
      set.at = end + (held.hand - end) * GIVE;
      held.trail.push([move.timeStamp, set.at]);
    }
    show();
  });
  const letGo = ({ type, pointerId, timeStamp }) => {
    if (pointerId !== held?.pointerId) return;
    const { trail } = held;
    held = undefined;
    part.classList.remove("is-held");
    if (type !== "pointerup") return go(nearest(set.at));
    const [lastTime, lastAt] = trail.at(-1);
    const speedOver = (ms, until) => {
      const [time, at] = trail.findLast(([time]) => until - time >= ms) ?? trail[0];
      return (lastAt - at) / Math.max(12, until - time);
    };
    // Use the slower of two speeds: over the last 12 ms, in case the pointer was slowing down, and over the last 80 ms, in case it paused before release.
    const last = speedOver(12, lastTime);
    const lately = speedOver(80, timeStamp);
    fling(Math.sign(last) * Math.min(Math.abs(last), Math.abs(lately)), timeStamp);
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) part.addEventListener(type, letGo);

  noRingByPointer(thermostat);
  show();
}
