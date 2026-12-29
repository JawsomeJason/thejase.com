import { across, link } from "../browser/link.js"
import { topics } from "../data/topics.js"
import { howTo } from "../how-to/steps.js"
import { howToPage, materialsPage } from "../how-to/how-to.js"
import { topicPage } from "../screens/topic.js"

const toilet = (folder) => ({
  address: howTo.address,
  html: howToPage(howTo, folder, {
    last: `\n<p>${across("Learn how upgrading the toilet can increase your home's value at HGTV's FrontDoor.com", "hgtv", "toilet")}.</p>`,
    more: [...howTo.more.map((one) => link(one)), link("Back to Bath Maximum Value Projects", "baths")],
  }),
})

const withFrontDoor = (text, topic) => text.replace(/^.*FrontDoor\.com/, (words) => across(words, "hgtv", topic))

const load = async (name, topic, photo) => {
  const { projects } = await import("../data/projects.js")
  const project = projects[name]
  const steps = project.steps.map((one) => ({ ...one, text: one.text.map((text) => withFrontDoor(text, project.frontDoor ?? topic)) }))
  return { ...project, name, steps, photo }
}

const project = (name, topic, photo, folder) => ({
  async load() {
    const one = await load(name, topic, photo)
    return { address: one.address, html: howToPage(one, folder) }
  },
})

const materials = (name, topic, photo, folder) => ({
  async load() {
    const one = await load(name, topic, photo)
    return { address: one.address.replace("index.html", "materials-and-tools/index.html"), html: materialsPage(one, folder) }
  },
})

const WITH_MATERIALS = ["install-a-countertop"]

const projectsOf = ({ id, feature, briefs, panels, guide }) =>
  [feature, ...briefs, ...panels, guide].flatMap(({ opens }, i) => (opens ? [[opens, id, `${id}-${i + 1}`]] : []))

export const screens = (folder) => new Map([
  ...topics.map(({ id, address }) => [id, { address, html: topicPage(topics, id, folder) }]),
  ...topics.flatMap(projectsOf).flatMap(([name, topic, photo]) => [
    [name, project(name, topic, photo, folder)],
    ...(WITH_MATERIALS.includes(name) ? [[`${name}-materials`, materials(name, topic, photo, folder)]] : []),
  ]),
  [howTo.name, toilet(folder)],
])
