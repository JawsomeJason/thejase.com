import { across, link } from "../browser/link.js"

const frontDoor = "FrontDoor.com"

export const story = (level, kind, { title, text, link: words, opens }, topic, photo, [width, height]) => `
<article class="story ${kind}">
<${level}>${kind === "guide" ? link(title, opens) : title}</${level}>
<img src="${photo}" width="${width}" height="${height}" alt="" decoding="sync">
<p>${text ? `${text.replace(frontDoor, across(frontDoor, "hgtv", topic))} ` : ""}${text.includes(frontDoor) ? across(words, "hgtv", topic) : link(words, opens)}</p>
</article>`
