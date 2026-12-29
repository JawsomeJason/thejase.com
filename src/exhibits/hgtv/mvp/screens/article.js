import { across, link } from "../browser/link.js"
import { frontDoor } from "../components/front-door.js"
import { calculators } from "../data/toilet.js"

const points = (all) => `<ul>
${all.map(([name, text]) => `<li>${name && `<b>${name}</b> `}${text}</li>`).join("\n")}
</ul>`

const articlePage = (kind, { title, published }, body) => `
<article class="article ${kind}" tabindex="-1">${frontDoor}
<nav aria-label="Breadcrumb">
<ol>
<li>${link("Homepage")}</li>
<li>${link("Sell")}</li>
<li aria-current="page">${title}</li>
</ol>
</nav>
<ul class="tools">
<li>${link("Share")}</li>
<li>${link("Email")}</li>
<li>${link("Print")}</li>
</ul>
<h2 id="title">${title}</h2>
<p class="byline">By FrontDoor.com | Published: ${published}</p>${body}
<aside>
<h3>Tools and Calculators</h3>
<ul>
${calculators.map(([name, text, to]) => `<li>${link(name, to)}<p>${text}</p></li>`).join("\n")}
</ul>
<p>${link("More Tools &amp; Calculators")}</p>
</aside>
</article>
`

const wayBack = ({ back, top }, here) => `
<h3>Back to: ${link("Maximum Value Home Improvement Projects", "home")}</h3>
<h3>Back to: ${link(back.words, back.to)}</h3>
<ol class="top">
${top.map(([name, to]) => `<li>${here && to === here ? `<b>${name}</b>` : link(name, to)}</li>`).join("\n")}
</ol>`

const howToLink = ({ words, to }) => `<p class="next">${to ? across(words, "diy-network", to) : link(words)}</p>`

export const advicePage = (advice, name, folder) =>
  articlePage("report", advice, `
<figure>
<img src="${folder(advice.photo)}" width="240" height="320" alt="" decoding="sync">
<figcaption>${advice.caption}</figcaption>
</figure>
${advice.lead.map((one) => `<p>${one}</p>`).join("\n")}
<h3>Current Trends</h3>
${points(advice.trends)}
<h3>Biggest Mistake</h3>
${advice.mistake.map((one) => `<p>${one}</p>`).join("\n")}
<h3>Expert Tips</h3>
${points(advice.tips)}
<p class="next">${link(advice.slideshow.words, advice.slideshow.to)}</p>
${howToLink(advice.howTo)}${wayBack(advice, name)}`)

export const galleryPage = (gallery, number, folder) => {
  const { name, pages } = gallery
  const photo = `<img src="${folder(`${name}-gallery-${number}.avif`)}" width="500" height="375" alt="" decoding="sync">`
  const isLast = number === pages.length
  return articlePage("slideshow", gallery, `
<p class="photo">${isLast ? photo : `<a href="#mvp/${name}-gallery-${number + 1}" aria-label="Next photo">${photo}</a>`}</p>
<p>${pages[number - 1]}</p>${isLast ? `\n${howToLink(gallery.howTo)}${wayBack(gallery)}` : ""}
<nav class="pages" aria-label="Pages">
<ol>
${pages.map((_, i) => `<li><a href="#mvp/${name}-gallery-${i + 1}"${i + 1 === number ? ' aria-current="page"' : ""}>${i + 1}</a></li>`).join("\n")}
</ol>
</nav>`)
}
