import { fileOf } from "../files.js"
import { setPages } from "../pages/pages.js"
import { fetchPictures, whenNear } from "../pages/pictures.js"
import { screens } from "./screens.js"

const root = document.querySelector(".do-it-yourself-topics")
const all = screens(fileOf)
const reset = setPages(root, all)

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
