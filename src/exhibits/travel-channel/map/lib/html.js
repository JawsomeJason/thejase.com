const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };

class Markup extends String {}

const text = (value) => {
  if (value instanceof Markup) return value;
  if (Array.isArray(value)) return value.map(text).join("");
  return String(value || "").replace(/[&<>"]/g, (sign) => ENTITIES[sign]);
};

export const html = (strings, ...values) => new Markup(String.raw({ raw: strings }, ...values.map(text)));
