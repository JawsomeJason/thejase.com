const person = (name, color) => ({ id: name.split(" ")[0].toLowerCase(), name, color });

const team = [
  person("Ada Lindqvist", "magenta"),
  person("Ben Okoro", "navy"),
  person("Carla Mendes", "plum"),
  person("Dev Anand", "green"),
  person("Elin Berg", "brown"),
  person("Farid Haddad", "blue"),
  person("Grace Tan", "teal"),
  person("Hugo Marsh", "orange"),
  person("Ines Duarte", "magenta"),
  person("Jonas Weber", "teal"),
  person("Lucia Romero", "green"),
  person("Mira Sato", "purple"),
  person("Priya Nair", "brown"),
  person("Tom Reilly", "orange"),
];
const known = new Map(team.map((one) => [one.id, one]));
export const people = [...team];

/* Anyone listed under Users can be put on a schedule. The invite window on the same page says who was added there. */
export function setInvited(names) {
  const added = names.filter((name) => !team.some((one) => one.name === name)).map((name, i) => ({ ...person(name, team[i % team.length].color), id: `invited-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` }));
  for (const one of added) known.set(one.id, one);
  people.splice(0, Infinity, ...[...team, ...added].sort((a, b) => a.name.localeCompare(b.name)));
}
export const personOf = (id) => known.get(id);
export const me = "farid";
