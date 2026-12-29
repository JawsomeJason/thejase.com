import { link } from "../browser/link.js"
import { masthead } from "../components/masthead.js"

const items = (all) => all.map((one) => `<li>${one}</li>`).join("\n")

const picture = (name, folder) => `<img src="${folder(`${name}.avif`)}" width="406" height="304" alt="" decoding="sync">`

const gallery = (names, folder) => `
<fieldset class="gallery">
<legend>Pictures of this step</legend>
${names.map((name, i) => `<label><input type="radio" name="picture"${i ? "" : " checked"}><img src="${folder(`${name}.avif`)}" width="92" height="69" alt="" decoding="sync">Image ${i + 1}</label>`).join("\n")}
${names.map((name) => picture(name, folder)).join("\n")}
</fieldset>`

const step = ({ name, text, pictures = [] }, number, folder, after = "") => `
<li>
<h4 id="step${number}" tabindex="-1">Step ${number}: ${name}</h4>
${text.map((one) => `<p>${one}</p>`).join("\n")}${after}
${pictures.length > 1 ? gallery(pictures, folder) : pictures.map((one) => picture(one, folder)).join("")}
</li>`

const part = (name, screen) => name.replace(/^[^(]+?(?= \(|$)/, (words) => link(words, screen))

const PARTS = { steps: "Step-by-Step", materials: "Materials & Tools" }

const partTabs = ({ name, parts, materials }, shown) => {
  const opens = { [PARTS.steps]: name, [PARTS.materials]: materials && `${name}-materials` }
  return `<ul class="parts">
${[PARTS.steps, ...parts].map((one) => (one === PARTS[shown] ? `<li aria-current="page">${one}</li>` : `<li>${part(one, opens[one])}</li>`)).join("\n")}
</ul>`
}

const page = (project, shown, folder, body) => `
<article class="instructions" tabindex="-1">${masthead(folder, project.section)}
<header class="title">
<ul class="tools">
${items(["Print", "E-mail"].map((one) => link(one)))}
</ul>
<h2 id="title">${project.title}</h2>
<p>${project.intro}</p>
${partTabs(project, shown)}
</header>${body}</article>`

const allAbout = (topics) => `
<section class="all-about">
<h3>All About…</h3>
<ul>
${items([...topics, "More Topics"].map((one) => link(one)))}
</ul>
</section>`

const similarProjects = (names) => `
<section class="similar">
<h3>Projects</h3>
<h4>Similar Projects</h4>
<ul>
${items(names.map((one) => link(one)))}
</ul>
</section>`

const morePart = (links) => `
<section>
<h3>More on Maximum Value Projects</h3>
<ul>
${items(links)}
</ul>
</section>`

export const materialsPage = (project, folder) => page(project, "materials", folder, `${allAbout(project.topics)}
<section class="needed">
<h3>Materials</h3>
<ul>
${items(project.materials)}
</ul>
<h3>Tools</h3>
<ul>
${items(project.tools)}
</ul>
</section>
`)

export const howToPage = (project, folder, { last = "", more = [] } = {}) => {
  const { photo, time, price, difficulty, steps, topics, similar } = project
  return page(project, "steps", folder, `
<section class="summary">
<img src="${folder(`${photo}.avif`)}" width="160" height="120" alt="" decoding="sync">
<dl>
<div class="time"><dt>Time</dt><dd>${time}</dd></div>
<div class="price"><dt>Price Range</dt><dd>${price}</dd></div>
<div><dt>Difficulty</dt><dd>${difficulty}</dd></div>
</dl>
<h3>In this Project you will:</h3>
<ol>
${items(steps.map(({ name }, i) => `<a href="#step${i + 1}">${name}</a>`))}
</ol>
</section>${allAbout(topics)}
<ol class="steps">${steps.map((one, i) => step(one, i + 1, folder, i === steps.length - 1 ? last : "")).join("")}
</ol>
${more.length + similar.length ? `<aside>${more.length ? morePart(more) : ""}${similar.length ? similarProjects(similar) : ""}
</aside>
` : ""}`)
}
