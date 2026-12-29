import { link } from "../browser/link.js"

export const list = (words, opens = {}) => `<ul>
${words.map((one) => `<li>${link(one, opens[one])}</li>`).join("\n")}
</ul>`

export const pod = (kind, title, inside) => `
<section class="pod ${kind}">
<h3>${title}</h3>
${inside}
</section>`

export const thumbnail = (photo) => `<img src="${photo}" width="96" height="73" alt="" decoding="sync">`
