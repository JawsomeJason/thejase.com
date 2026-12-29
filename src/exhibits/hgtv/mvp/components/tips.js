import { across, link } from "../browser/link.js"

const GUIDES = [
  "Pricing and Home Value Guide",
  "10 Ways to Increase Home Value",
  "Top 10 Home Updates",
  "Selling Smart in a Buyer's Market",
  "Ultimate Staging Guide",
  "Home Seller's Guide",
]

export const tips = (id, diy) => `
<section class="tips">
<h3>More Tips for Adding Home Value</h3>
<ul>
${diy ? `<li>${across(diy, "diy-network", id)}</li>\n` : ""}${GUIDES.map((guide) => `<li>${link(guide)}</li>`).join("\n")}
</ul>
</section>`
