import { link } from "../browser/link.js"

const SECTIONS = ["Painting", "Windows, Walls &amp; Doors", "Floors", "Decorating", "Remodeling", "Electrical", "Plumbing", "Bathroom", "Kitchen", "Outdoors"]

export const masthead = (folder, section) => `
<header class="masthead">
<img src="${folder(`logo.svg`)}" width="88" height="62" alt="DIY Network">
<form role="search" inert>
<input type="search" aria-label="Search DIY Network" placeholder="Find Projects, How-tos and Experts' Advice" disabled>
<button disabled>Search</button>
</form>
<p>${link("Easy Project Finder")}</p>
<ul class="sections">
${["Home Improvement", "Shows", "Experts &amp; Hosts"].map((one) => `<li>${link(one)}</li>`).join("\n")}
</ul>
<ul class="services">
${["Video Library", "Shop Products", "Sign In or Join"].map((one) => `<li>${link(one)}</li>`).join("\n")}
</ul>
<ul class="rooms">
${SECTIONS.map((one) => `<li${one === section ? ' aria-current="true"' : ""}>${link(one)}</li>`).join("\n")}
<li>${link("all spaces")}</li>
</ul>
</header>`
