import { fileOf } from "../files.js"
import { browse } from "../browser/browse.js"
import { fetchPictures, whenNear } from "../browser/pictures.js"
import { screens } from "./screens.js"

const root = document.querySelector(".do-it-yourself-topics")
const all = screens(fileOf)
const reset = browse(root, { screens: all })

root.story = {
  words: "Pick a project",
  begin: ".topics [aria-current]",
  steps: [
    { name: "Kitchens", wait: 1100 },
    { name: "Baths", press: '.topics [href="#mvp/baths"]', wait: 1500 },
    { name: "Storage", press: '.topics [href="#mvp/storage"]', wait: 1600 },
  ],
  reset,
}

whenNear(root, () => ["kitchens", "baths", "storage"].forEach((name) => fetchPictures(all.get(name).html)))
