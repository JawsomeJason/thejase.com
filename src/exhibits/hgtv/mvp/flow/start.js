import { fileOf } from "../files.js"
import { browse } from "../browser/browse.js"
import { fetchPictures, whenNear } from "../browser/pictures.js"
import { drawShields } from "../components/ratings.js"
import { startCalculator } from "../screens/calculator.js"
import { screens } from "./screens.js"

const root = document.querySelector(".maximum-value-projects")
const all = screens(fileOf)

function opened(view) {
  drawShields(view)
  startCalculator(view)
  for (const { hash } of view.querySelectorAll(".pages a")) fetchPictures(all.get(hash.replace("#mvp/", "")).html)
}

const reset = browse(root, { screens: all, opened })

root.story = {
  words: "Pick a month",
  begin: ".months [aria-current]",
  steps: [
    { name: "January", wait: 2600 },
    { name: "February", press: '.months [href="#mvp/baths"]', wait: 2800 },
    { name: "All twelve", press: '.months [href="#mvp/home"]', wait: 2200 },
    { name: "December", press: '.topics [href="#mvp/on-a-budget"]', wait: 2800 },
  ],
  reset,
}

whenNear(root, () => ["kitchens", "baths", "home", "on-a-budget"].forEach((name) => fetchPictures(all.get(name).html)))
