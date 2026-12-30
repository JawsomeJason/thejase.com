import { HtmlValidate } from "html-validate";

/** An exhibit stands in a shadow root and is a document of its own: its headings, landmarks and links are not the page's. */
export function withoutExhibits(html) {
  let own = "";
  let depth = 0;
  let from = 0;
  for (const { 0: tag, index } of html.matchAll(/<template\b[^>]*>|<\/template>/g)) {
    if (tag.startsWith("</")) {
      if (depth && !--depth) from = index + tag.length;
    } else if (depth) depth++;
    else if (/shadowrootmode/.test(tag)) {
      own += html.slice(from, index);
      depth = 1;
    }
  }
  return own + html.slice(from);
}

const validator = new HtmlValidate({
  extends: ["html-validate:recommended"],
  rules: {
    // Astro writes attributes and the doctype its own way.
    "attribute-boolean-style": "off",
    "attribute-empty-style": "off",
    "doctype-style": "off",
    "long-title": "off",
    "no-trailing-whitespace": "off",
    "no-raw-characters": ["error", { relaxed: true }],
    // submit and text are what the standard says without the word.
    "no-implicit-button-type": "off",
    "no-implicit-input-type": "off",
    "heading-level": ["error", { minInitialRank: "h1" }],
    // An input cannot hold the foil and the hologram of a word that somebody types.
    "prefer-native-element": ["error", { exclude: ["textbox"] }],
    "no-inline-style": ["error", { allowedProperties: [] }],
  },
});

export async function htmlProblems(html) {
  const { results } = await validator.validateString(withoutExhibits(html));
  return results.flatMap(({ messages }) => messages.map(({ ruleId, message, line }) => `line ${line}: ${message} (${ruleId})`));
}
