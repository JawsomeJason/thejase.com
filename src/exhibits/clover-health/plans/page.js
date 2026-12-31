import { BENEFITS, PLANS } from "./rows.js";

const STAR = `<svg class="icon" viewBox="0 0 70 67.69" aria-hidden="true"><path d="M36.44,0C55.6,0,70,10.95,70,33.42c0,11.23-4.18,20.16-10.95,25.92c-6.48,5.62-15.27,8.35-25.21,8.35 C14.55,67.69,0,56.6,0,34.14C0,12.1,15.7,0,36.44,0"/><path fill="#fff" d="M37.52,13.41l4.74,9.74l10.6,1.56c2.05,0.3,2.87,2.85,1.38,4.32l-7.67,7.59l1.81,10.71 c0.35,2.07-1.79,3.65-3.62,2.67l-9.48-5.06L25.8,50c-1.83,0.98-3.97-0.6-3.62-2.67l1.81-10.71l-7.67-7.59 c-1.48-1.46-0.66-4.02,1.38-4.32l10.6-1.56l4.74-9.74C33.95,11.53,36.6,11.53,37.52,13.41"/></svg>`;
const YES = `<svg class="yes" viewBox="0 0 1792 1792" role="img" aria-label="Included"><path d="M1671 566q0 40-28 68l-724 724-136 136q-28 28-68 28t-68-28l-136-136-362-362q-28-28-28-68t28-68l136-136q28-28 68-28t68 28l294 295 656-657q28-28 68-28t68 28l136 136q28 28 28 68z"/></svg>`;
const NO = `<span class="no" role="img" aria-label="Not included"></span>`;

/* A row that is no longer a table row for CSS is no row for some screen readers either, so each part says its role. */
const benefit = ({ name, about, has }) =>
  `<tr role="row"><th scope="row" role="rowheader"><p class="name">${name}</p><p class="about">${about}</p></th>${has.map((it) => `<td role="cell"><p>${it ? YES : NO}</p></td>`).join("")}</tr>`;

const plan = ({ name, price, about }) =>
  `<th scope="col" role="columnheader" aria-label="${name}"><p class="plan">${name}</p><p class="price">${price}</p><p class="about-plan">${about}</p><a>View full benefits</a></th>`;

export const page = `<div class="old-site plans-window" data-site="clover-health"><template shadowrootmode="open">
<div class="page" tabindex="0" role="region" aria-labelledby="available">
<table role="table" aria-labelledby="available">
<thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><p class="name" id="available">Available plans</p><p class="about">Here are the plans available in your area. If you have any questions, don’t hesitate to <a>give us a call.</a></p></th>${PLANS.map(plan).join("")}</tr></thead>
<tbody role="rowgroup"><tr class="group" role="row"><th colspan="${PLANS.length + 1}" scope="rowgroup" role="rowheader">${STAR}<div><h3>Extra benefits and services</h3><p>Clover plans include these important benefits and services. Original Medicare doesn’t.</p></div></th></tr>${BENEFITS.map(benefit).join("")}</tbody>
<tbody class="choose" role="rowgroup"><tr role="row"><td class="empty" role="cell"></td>${PLANS.map(({ name }) => `<td role="cell"><a class="select">Select ${name}</a></td>`).join("")}</tr></tbody>
</table>
</div>
</template></div>`;
