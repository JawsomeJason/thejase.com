import { frontDoor } from "../components/front-door.js"
import { link } from "../browser/link.js"
import { byYear, mortgage } from "../lib/mortgage.js"

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })

const field = (label, name, value, rules = "") => `<p><label>${label} <input type="number" name="${name}" value="${value}" min="0" step="any" required ${rules}></label></p>`

export const calculatorPage = (tools) => `
<article class="article calculator" tabindex="-1">${frontDoor}
<nav aria-label="Breadcrumb">
<ol>
<li>${link("Homepage")}</li>
<li>${link("Tools")}</li>
<li aria-current="page">Mortgage Calculator</li>
</ol>
</nav>
<h2 id="title">comprehensive mortgage calculator</h2>
<p>The loan amount, the interest rate, and the term of the mortgage can have a dramatic effect on the total amount you will eventually pay for the property. Further, mortgage payments typically will include monthly allocations of property taxes, hazard insurance, and (if applicable) private mortgage insurance (PMI). See the impact of these variables along with an amortization schedule.</p>
<form class="loan">
<fieldset>
<legend>Loan Information</legend>
${field("Loan amount", "loan", 388000, 'max="100000000"')}
${field("Annual interest rate e.g. 6.3", "rate", 6.7, 'max="100"')}
<p><label>Number of months: (30yrs=360) <input type="number" name="months" value="360" min="1" max="600" required></label></p>
<p><label>Desired amortization schedule <select name="schedule"><option>Monthly</option><option>Yearly</option></select></label></p>
</fieldset>
<fieldset>
<legend>Property Information</legend>
${field("Sale price of property", "price", 485000)}
${field("Annual property taxes", "taxes", 6000)}
${field("Annual hazard insurance", "insurance", 0)}
${field("Monthly private mortgage insurance", "pmi", 0)}
</fieldset>
<button>CALCULATE</button>
</form>
<section class="result" aria-live="polite"></section>
<section class="tools-list">
<h3>Most Popular Tools</h3>
<ul>
${tools.map(([name, text, to]) => `<li>${to ? `<b>${name}</b>` : link(name)}<p>${text}</p></li>`).join("\n")}
</ul>
</section>
</article>
`

const result = ({ loan, rate, months, price, taxes, insurance, pmi, schedule }) => {
  const { payment, interest, rows } = mortgage({ loan, rate, months })
  const monthly = schedule === "Monthly"
  const lines = [
    ["Principal and interest", payment],
    ["Property taxes", taxes / 12],
    ["Hazard insurance", insurance / 12],
    ["Private mortgage insurance", pmi],
    ["Monthly payment", payment + taxes / 12 + insurance / 12 + pmi],
    ["Down payment", Math.max(0, price - loan)],
    ["Total interest", interest],
  ]
  return `
<h3>Your monthly payment is ${dollars.format(lines[4][1])}</h3>
<dl>
${lines.map(([name, value]) => `<div><dt>${name}</dt><dd>${dollars.format(value)}</dd></div>`).join("\n")}
</dl>
<div class="schedule" role="region" aria-label="Amortization schedule" tabindex="0">
<table>
<caption>Amortization schedule</caption>
<thead><tr><th scope="col">${monthly ? "Month" : "Year"}</th><th scope="col">Principal</th><th scope="col">Interest</th><th scope="col">Balance</th></tr></thead>
<tbody>
${(monthly ? rows : byYear(rows)).map((row) => `<tr><th scope="row">${row.month ?? row.year}</th>${[row.principal, row.interest, row.balance].map((value) => `<td>${dollars.format(value)}</td>`).join("")}</tr>`).join("\n")}
</tbody>
</table>
</div>`
}

export function startCalculator(view) {
  view.querySelector(".loan")?.addEventListener("submit", (event) => {
    event.preventDefault()
    const { schedule, ...numbers } = Object.fromEntries(new FormData(event.target))
    const values = Object.fromEntries(Object.entries(numbers).map(([name, value]) => [name, Number(value)]))
    view.querySelector(".result").innerHTML = result({ ...values, schedule })
  })
}
