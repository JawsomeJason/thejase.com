import { across, link } from "../browser/link.js"

export const topic = ({ id, name, about, call, diy, projects }, photo) => `
<li>
<h4>${link(name, id)}</h4>
<img src="${photo}" width="160" height="120" alt="" decoding="sync">
<p>${about}</p>
<p class="call">${link(call, id)}</p>
<h5>Projects</h5>
<ul>
${projects.map((one) => `<li>${one}</li>`).join("\n")}
</ul>
<p class="diy">${across(diy, "diy-network", id)}</p>
</li>`
