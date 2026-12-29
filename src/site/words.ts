import deck from "../content/deck.json";
import labels from "../content/labels.json";

export { deck, labels };

/** Curly quotes, as the site prints them. */
export const typeset = (words: string) => words.replace(/"([^"]*)"/g, "“$1”").replaceAll("'", "’");

const escaped = (words: string) => words.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
/** The same words with the stressed ones marked. */
export const stressed = (words: string) => {
  const stressedWords = labels.strong.reduce((said, part) => said.replace(part, `<em>${part}</em>`), escaped(words));
  return typeset(labels.keepTogether.reduce((said, part) => said.replaceAll(part, part.replace(" ", "&nbsp;")), stressedWords));
};
