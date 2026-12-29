export const zones = [
  { id: "pacific", name: "Pacific Time (US & Canada)", utc: "-08:00", summer: -7 },
  { id: "mountain", name: "Mountain Time (US & Canada)", utc: "-07:00", summer: -6 },
  { id: "central", name: "Central Time (US & Canada)", utc: "-06:00", summer: -5 },
  { id: "eastern", name: "Eastern Time (US & Canada)", utc: "-05:00", summer: -4 },
  { id: "london", name: "London", utc: "+00:00", summer: 1 },
  { id: "berlin", name: "Berlin", utc: "+01:00", summer: 2 },
];
export const zoneOf = (id) => zones.find((zone) => zone.id === id);
