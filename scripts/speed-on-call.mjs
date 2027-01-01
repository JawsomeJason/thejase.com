const today = () => new Date().toLocaleDateString("sv");

/** False when the owner called for a run today. It fits the `skip` of a test. */
export function reasonToSkipSpeedRun(call = process.env.SPEED_CALL ?? "", day = today()) {
  const [, date, words] = call.match(/^(\d{4}-\d\d-\d\d): *(\S.*)$/) ?? [];
  if (words && date === day) return false;
  return `speed runs only start when the owner of the site calls for one, and ${date ? `this call is of ${date}` : "nobody gave a call"}`;
}

export function startOnlyOnCall(again) {
  const why = reasonToSkipSpeedRun();
  if (!why) return console.log(`speed run, called for on ${process.env.SPEED_CALL}`);
  console.error(`refused: ${why}.\nWhen the owner asks, put the words in: SPEED_CALL="${today()}: <the words>" ${again}`);
  process.exit(2);
}
