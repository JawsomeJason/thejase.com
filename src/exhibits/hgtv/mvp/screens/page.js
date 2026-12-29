import { frontDoor } from "../components/front-door.js"
import { project } from "../components/project.js"
import { tips } from "../components/tips.js"
import { topic } from "../components/topic.js"

const current = (chosen) => (chosen ? ' aria-current="page"' : "")

const page = (months, shown, body) => `
<article class="month" tabindex="-1">${frontDoor}
<header class="banner">
<h2 id="title"><a href="#mvp/home"${current(shown === "home")}>Maximum Value Projects</a></h2>
<p>Get the Most Out of Your Home Improvement</p>
</header>
<nav class="months" aria-label="All projects">
<ul>
<li><a href="#mvp/home"${current(shown === "home")}>Home</a></li>
${months.map(({ id, month, tab }) => `<li><a href="#mvp/${id}" data-month="${month}"${current(id === shown)}>${tab}</a></li>`).join("\n")}
</ul>
</nav>${body}
</article>
`

export const monthPage = (months, shown, folder) => {
  const { id, title, intro, projects, expert, diy } = months.find(({ id }) => id === shown)
  return page(months, id, `
<h3>${title}</h3>
<p>${intro}</p>
<ul class="projects">${projects.map((one, i) => project(one, `${folder(`${id}-${i + 1}.avif`)}`)).join("")}
</ul>
<aside>
<h3>${expert.title}</h3>
<blockquote>
<p>${expert.words}</p>
</blockquote>${tips(id, diy)}
</aside>`)
}

export const homePage = (months, { title, intro, topics }, folder) =>
  page(months, "home", `
<h3>${title}</h3>
<p>${intro}</p>
<ul class="topics">${topics.map((one) => topic(one, `${folder(`${one.id}-1.avif`)}`)).join("")}
</ul>
<aside>${tips("home")}
</aside>`)
