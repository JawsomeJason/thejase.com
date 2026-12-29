import { appliances } from "../data/appliances.js"
import { cabinets } from "../data/cabinets.js"
import * as countertops from "../data/countertops.js"
import { flooring } from "../data/flooring.js"
import { kitchenStorage } from "../data/kitchen-storage.js"
import { months } from "../data/months.js"
import { overview } from "../data/overview.js"
import * as toilet from "../data/toilet.js"
import { advicePage, galleryPage } from "../screens/article.js"
import { calculatorPage } from "../screens/calculator.js"
import { homePage, monthPage } from "../screens/page.js"

const advice = { appliances, countertops: countertops.advice, cabinets, flooring, "kitchen-storage": kitchenStorage, toilet: toilet.advice }

const galleryPages = (gallery, folder) => gallery.pages.map((_, i) => [`${gallery.name}-gallery-${i + 1}`, {
  address: i ? `${gallery.address}/p${i + 1}` : gallery.address,
  html: galleryPage(gallery, i + 1, folder),
}])

export const screens = (folder) => new Map([
  ...months.map(({ id, address }) => [id, { address, html: monthPage(months, id, folder) }]),
  ["home", { address: overview.address, html: homePage(months, overview, folder) }],
  ...Object.entries(advice).map(([name, one]) => [name, { address: one.address, html: advicePage(one, name, folder) }]),
  ...galleryPages(countertops.gallery, folder),
  ...galleryPages(toilet.gallery, folder),
  ["mortgage-calculator", { address: "http://www.frontdoor.com/tools/calculators/mortgage-calculator.aspx", html: calculatorPage(toilet.calculators) }],
])
