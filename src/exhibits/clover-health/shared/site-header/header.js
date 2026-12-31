const LOGO = `<svg viewBox="0 0 2052 470" fill="#0d6d5f" aria-hidden="true"><path fill-rule="evenodd" d="M478 1C466 2,456 3,452 5C444 9,445 -12,445 219C445 346,445 428,446 433C447 442,451 450,456 454C461 458,469 461,478 462C490 464,546 463,561 462C575 460,579 459,583 455L585 452 585 241C585 95,585 29,584 26C581 13,574 6,559 2C555 1,546 1,518 0C498 0,480 0,478 1M205 7C180 10,163 13,145 19C62 47,9 118,1 212C0 219,0 231,0 240C-0 367,61 447,173 466C206 472,249 471,281 465C325 457,361 436,382 408C389 399,396 384,399 373C402 361,402 340,398 333C395 325,391 321,385 318C381 316,379 316,373 316C366 317,364 317,351 324C329 335,311 341,288 345C273 347,246 347,234 345C204 339,181 326,167 304C158 292,151 272,147 252C144 232,145 197,149 177C159 128,190 103,232 110C258 115,281 137,304 178C312 192,317 198,325 200C332 201,335 201,343 200C367 194,386 174,395 145C398 134,399 108,397 97C388 57,353 27,300 14C278 8,263 7,234 7C220 6,207 6,205 7M807 116C736 122,682 154,655 208C641 235,635 265,636 302C638 353,653 391,683 421C701 439,719 450,744 458C768 466,786 468,819 468C840 467,845 467,857 465C916 453,958 423,982 376C995 349,1000 325,1000 290C1000 260,997 240,989 217C968 161,921 125,854 117C842 116,819 115,807 116M1576 116C1549 117,1525 123,1504 134C1462 154,1433 192,1421 242C1417 260,1416 273,1416 296C1416 332,1421 357,1434 383C1453 421,1486 448,1530 460C1549 466,1560 467,1587 468C1621 468,1643 465,1665 457C1703 444,1733 415,1739 386C1743 372,1741 362,1734 358C1731 356,1730 356,1718 356C1711 357,1699 358,1692 358C1676 360,1641 360,1630 358C1615 356,1603 352,1592 347C1583 343,1580 340,1574 334C1568 328,1564 323,1562 318L1558 311 1624 311C1696 311,1727 310,1732 308C1740 304,1742 297,1742 271C1742 230,1735 201,1717 175C1697 143,1663 124,1620 118C1609 116,1586 115,1576 116M1990 116C1978 118,1966 122,1954 131C1946 136,1934 150,1927 160C1924 164,1921 168,1921 168C1921 168,1919 162,1918 155C1913 126,1907 122,1857 122C1826 122,1801 124,1795 128C1788 131,1789 119,1789 283C1789 370,1790 434,1790 437C1793 452,1802 459,1820 462C1828 463,1837 463,1867 463C1906 462,1916 461,1923 458C1929 454,1929 461,1929 344C1929 285,1929 238,1929 237C1929 237,1935 236,1941 235C1955 233,1991 233,2009 235C2031 238,2037 237,2042 230C2048 220,2052 191,2050 169C2048 143,2039 128,2023 120C2013 116,2003 114,1990 116M1047 123C1041 124,1034 125,1031 126C1017 130,1018 138,1041 211C1069 302,1100 389,1116 419C1127 443,1140 454,1159 458C1180 464,1229 464,1253 460C1272 457,1279 453,1286 444C1291 436,1311 391,1329 347C1355 280,1381 202,1390 162C1392 153,1393 141,1391 136C1389 132,1384 127,1379 125C1371 123,1339 122,1312 122C1261 124,1257 125,1253 140C1252 143,1248 163,1244 185C1231 248,1212 331,1209 334C1206 337,1205 334,1199 309C1192 279,1184 244,1176 202C1165 145,1164 143,1162 138C1155 128,1146 124,1121 123C1101 122,1063 122,1047 123M1576 194C1560 199,1551 215,1549 241L1549 250 1591 250L1633 250 1633 245C1631 233,1623 216,1616 207C1607 196,1590 190,1576 194M802 210C789 214,782 226,779 246C777 254,778 281,780 296C784 320,790 343,797 356C802 365,811 374,817 376C823 378,833 379,838 377C847 374,853 366,857 353C859 344,860 319,858 299C853 255,844 228,831 216C823 208,813 206,802 210"/></svg>`;
const GLOBE = `<svg aria-hidden="true" viewBox="0 0 17 17"><circle cx="8.5" cy="8.5" r="8.5" fill="#0d6d5f"/><path d="M5 2c3-1 4 1 3 3S4 6 4 8s3 1 4 3-1 3-2 4c-3-2-5-5-5-8zm7 4c2-1 3 0 4 2-1 3-2 4-3 4-2-1-3-5-1-6z" fill="#fff"/></svg>`;
const BARS = `<svg aria-hidden="true" viewBox="0 0 16 14" fill="#0d6d5f"><path d="M0 0h16v3H0zm0 5.5h16v3H0zM0 11h16v3H0z"/></svg>`;

const MEMBERS = [
  ["Find a Provider / Pharmacy", "find-provider"],
  ["Formulary", "formulary"],
  ["Plan Documents", "plan-documents"],
  ["Supplemental Benefits", "supplemental-benefits"],
  ["Mail Order Rx", "mail-order-pharmacy"],
  ["Contact Us", "contact-us"],
];
const WHY = [
  ["About Clover", "about-clover"],
  ["Member Stories", "member-stories"],
  ["Upcoming Events", "upcoming-events"],
];
const ABOUT = [
  ["Our Story", "our-story"],
  ["Press", "press"],
  ["Careers", "careers"],
  ["Flu Shot Monitor", "flu-shot-monitor"],
];
const PAGES = ["plans", "formulary", "plan-documents"];

const mark = (slug, current) => (slug === current ? ' aria-current="page"' : "");
const link = ([words, slug], current) =>
  `<a href="#${slug}"${PAGES.includes(slug) ? ` data-page="${slug}"` : ""}${mark(slug, current)}>${words}</a>`;
const item = (entry, current) => `<li>${link(entry, current)}</li>`;
const group = (words, entries, current) =>
  `<li><details class="group" name="site-header"><summary>${words}</summary><ul>${entries.map((entry) => item(entry, current)).join("")}</ul></details></li>`;

/** @param {"plans" | "formulary" | "plan-documents"} [current] */
export const header = (current) => `<header class="site-header">
<a class="logo" href="#home" aria-label="Clover homepage">${LOGO}</a>
<details class="menu"><summary aria-label="Toggle navigation">${BARS}</summary><nav>
<a class="call" href="#call">Call now</a>
<ul class="items">${group("Why Clover", WHY, current)}${item(["Plans", "plans"], current)}${group("Members", MEMBERS, current)}${group("About Us", ABOUT, current)}</ul>
<ul class="items">${item(["For Providers", "providers"], current)}${item(["For Brokers", "brokers"], current)}</ul>
</nav></details>
<details class="languages" name="site-header"><summary>${GLOBE} EN</summary><ul><li><a href="#en" title="Change language to: English" aria-current="true">EN</a></li><li><a href="#es" title="Change language to: Spanish">ES</a></li></ul></details>
<a class="call" href="#call">1-800-836-6890 (TTY 711)</a>
</header>`;
