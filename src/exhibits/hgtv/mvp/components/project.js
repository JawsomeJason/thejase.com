import { across, link } from "../browser/link.js"

const LABELS = ["Trend", "Cost", "Effort", '<abbr title="Return on Investment">ROI</abbr>']

export const project = ({ name, about, ratings, more, opens = [] }, photo) => `
<li>
<h4>${link(name, opens[0])}</h4>
<img src="${photo}" width="92" height="69" alt="" decoding="sync">
<p>${about}</p>
<h5>Ratings (out of 5)</h5>
<p class="scale">Ratings are out of 5.</p>
<ul class="ratings">
${LABELS.map((label, i) => `<li>${label}: <span>${ratings[i]}</span></li>`).join("\n")}
</ul>
<h5>More Information</h5>
<ul class="more">
<li class="advice">${link(more[0], opens[0])}</li>
<li class="photos">${link(more[1], opens[1])}</li>
<li class="how-to">${opens[2] ? across(more[2], "diy-network", opens[2]) : link(more[2])}</li>
</ul>
</li>`
