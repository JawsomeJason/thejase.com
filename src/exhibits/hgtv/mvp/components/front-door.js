import { link } from "../browser/link.js"

export const frontDoor = `
<header class="front-door">
<p class="logo">HGTV's FrontDoor</p>
<ul>
${["Buying", "Selling", "Guides &amp; Advice", "Explore Cities"].map((one) => `<li>${link(one)}</li>`).join("\n")}
</ul>
<p>${link("MyFrontDoor")}: ${link("Sign In")} or ${link("Register")}</p>
<form role="search" inert>
<label>Search Homes, Info &amp; Advice: <input type="search" placeholder="Search City, State or Zip Code" disabled></label>
${link("properties")}
<button disabled>Search</button>
</form>
</header>`
