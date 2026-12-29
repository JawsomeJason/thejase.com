import { across, link } from "../browser/link.js"
import { masthead } from "../components/masthead.js"
import { list, pod, thumbnail } from "../components/pod.js"
import { story } from "../components/story.js"

const PHOTOS = { feature: [266, 200], brief: [96, 73], panel: [160, 120] }

export const topicPage = (topics, shown, folder) => {
  const topic = topics.find(({ id }) => id === shown)
  const photo = (number) => `${folder(`${shown}-${number}.avif`)}`
  const tell = (level, kind, one, number) => story(level, kind, one, shown, photo(number), PHOTOS[kind])
  return `
<article class="topic" data-section="${topic.section ?? "Home Improvement"}" tabindex="-1">${masthead(folder, topic.section)}
<header class="banner">
<h2 id="title">Maximum Value Projects</h2>
</header>
<nav class="topics" aria-label="Topics">
<ul>
${topics.map(({ id, tab }) => `<li><a href="#mvp/${id}"${id === shown ? ' aria-current="page"' : ""}>${tab}</a></li>`).join("\n")}
</ul>
</nav>
<section class="lead">
<h3>${topic.lead}</h3>${tell("h4", "feature", topic.feature, 1)}${topic.briefs.map((one, i) => tell("h4", "brief", one, i + 2)).join("")}
</section>
${topic.panels.map((one, i) => tell("h3", "panel", one, i + 4)).join("")}
<section class="about">
<h3>All About...</h3>
${list([...topic.about, "More Topics"])}
</section>${story("h3", "guide", topic.guide, shown, photo(7), PHOTOS.brief)}
<section class="shop">
<h3>${topic.shop.title}</h3>
${thumbnail(photo(8))}
${list(topic.shop.links)}
</section>
<aside>${pod("inside", "Inside Maximum Value Projects", list(topic.inside, topic.opens))}${
    pod("payback", "Maximum Return on Investment", `<p>${across(topic.payback, "hgtv", shown)}</p>`)}${
    topic.upkeep ? pod("upkeep", topic.upkeep.title, `${thumbnail(photo(9))}\n${list(topic.upkeep.links)}`) : ""}${
    topic.space ? pod("space", "Rate My Space", `${thumbnail(photo(10))}\n<p>${topic.space.text} ${link(topic.space.link)}</p>`) : ""}
</aside>
</article>
`
}
