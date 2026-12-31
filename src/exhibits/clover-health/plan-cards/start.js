import { startFilter } from "../shared/filter/start.js";
import { ZIP_CODES } from "./zip-codes.js";

const countyOf = (zip) => Object.keys(ZIP_CODES).find((county) => ZIP_CODES[county].includes(zip));

const root = document.querySelector('[data-site="clover-health-plan-cards"]').shadowRoot;
startFilter(root.querySelector(".filter"), ({ dataset }, { zip, year }) => dataset.year === year && dataset.counties.split(", ").includes(countyOf(zip)));
