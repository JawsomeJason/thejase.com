import { HOUR } from "../lib/shifts.js";
import { midnight, partsOf } from "../lib/dates.js";

export const NOW_UTC = Date.UTC(2015, 6, 1, 18, 45);

export const newLayer = (now, id) => ({
  id,
  isNew: true,
  people: [],
  type: "weekly",
  every: 1,
  unit: "weeks",
  handoff: { weekday: partsOf(now).weekday, time: 0 },
  start: midnight(now),
});
export const newSchedule = (now, name = "") => ({
  id: null,
  name,
  zone: "pacific",
  since: now,
  team: "",
  policy: null,
  layers: [newLayer(now, 1)],
});

const june = (date, hour = 0) => Date.UTC(2015, 5, date, hour);
const saved = (id, name, team, policy, layer) => ({
  id,
  name,
  team,
  policy,
  zone: "pacific",
  since: june(1),
  layers: [{ ...newLayer(june(1), 1), isNew: false, ...layer }],
});

export const savedSchedules = () => [
  saved("secondary", "Secondary", "Web", "Web App", { people: ["ben", "grace", "farid"], handoff: { weekday: 1, time: 9 * HOUR } }),
  saved("storage", "Storage", "Data", "Database", {
    people: ["ines", "carla"],
    type: "custom",
    every: 2,
    unit: "days",
    handoff: { weekday: 1, time: 10 * HOUR },
  }),
];
