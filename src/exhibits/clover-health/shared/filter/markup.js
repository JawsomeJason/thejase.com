const ICONS = {
  none: "M1277 1122q0-26-19-45l-181-181 181-181q19-19 19-45 0-27-19-46l-90-90q-19-19-46-19-26 0-45 19l-181 181-181-181q-19-19-45-19-27 0-46 19l-90 90q-19 19-19 46 0 26 19 45l181 181-181 181q-19 19-19 45 0 27 19 46l90 90q19 19 46 19 26 0 45-19l181-181 181 181q19 19 45 19 27 0 46-19l90-90q19-19 19-46zm387-226q0 209-103 385.5t-279.5 279.5-385.5 103-385.5-103-279.5-279.5-103-385.5 103-385.5 279.5-279.5 385.5-103 385.5 103 279.5 279.5 103 385.5z",
  away: "M1490 1322q0 40-28 68l-136 136q-28 28-68 28t-68-28l-294-294-294 294q-28 28-68 28t-68-28l-136-136q-28-28-28-68t28-68l294-294-294-294q-28-28-28-68t28-68l136-136q28-28 68-28t68 28l294 294 294-294q28-28 68-28t68 28l136 136q28 28 28 68t-28 68l-294 294 294 294q28 28 28 68z",
  unset: "M1152 640q0-106-75-181t-181-75-181 75-75 181 75 181 181 75 181-75 75-181zm256 0q0 109-33 179l-364 774q-16 33-47.5 52t-67.5 19-67.5-19-46.5-52l-365-774q-33-70-33-179 0-212 150-362t362-150 362 150 150 362z",
};

const message = (kind, icon, [title, text]) => `<div class="message ${kind}">
  <svg viewBox="0 0 1792 1792" aria-hidden="true"><path d="${ICONS[icon]}"/></svg>
  <p class="title">${title}</p>
  <p class="more">${text}</p>
</div>`;

const showOnly = (items, isOpenAtFirst) => items.replace(/<article [^>]*>/g, (tag) => (isOpenAtFirst?.(tag) ? tag : tag.replace(">", " hidden>")));

/** @param {{ id: string, title: string, text: string, fields: string, button: string, none: string[], noneIcon?: "none" | "away", unset: string[], items: string, isOpenAtFirst?: (tag: string) => boolean }} parts */
export const filter = ({ id, title, text, fields, button, none, noneIcon = "none", unset, items, isOpenAtFirst }) => `<section class="filter" data-list="${id}" aria-labelledby="${id}-title"${isOpenAtFirst ? " data-asked" : ""}>
<h1 id="${id}-title" tabindex="-1">${title}</h1>
<p>${text}</p>
<form method="dialog" autocomplete="off">
${fields}
<div><button class="button">${button}</button></div>
</form>
<p class="found" role="status"></p>
${message("none", noneIcon, none)}
${message("unset", "unset", unset)}
<div class="items">
${showOnly(items, isOpenAtFirst)}</div>
</section>`;
