export const EVENT = {
  kind: "Focus on:",
  title: "Every Color",
  text: "Loved for years, and ready for a new home. Our sellers took the brightest old things off their own shelves. There is one of each, so if you love it, take it.",
  quote: "“If it makes you smile from across the room, bring it home.”",
};
export const UNTIL = "April 5, 2014, 7 am PDT";
export const SHIPPING = "The seller ships within 5 days, to anywhere in the continental US.";
export const NOTES = [
  ["Porch Swing Pat", "This would look so good in my hallway. Does it come from a home without smokers?"],
  ["", "It does. Ask me anything else you want to know."],
];
export const dollars = (amount) => `$${amount.toLocaleString("en-US")}`;
export const escape = (text) => text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt()};`);
