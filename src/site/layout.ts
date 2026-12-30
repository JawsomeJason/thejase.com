import type { Company } from "./words.ts";

type Layout = "low" | "high" | "turned";
type Opening = { exhibit: string; leads: "job" | "project" } | { project: string } | undefined;

interface CompanyLayout {
  /** low: words left, a low block of color. high: words left, a high block. turned: words right. No two neighbors the same. */
  layout: Layout;
  /** What stands in the first window. Without it, the company's own home page. */
  opens?: Opening;
  /** Which sentence of the job leads, when it is not the first. */
  jobSentence?: number;
  /** Facts that stand beside one project: how each begins, or "changed" for what came of the work. */
  beside?: Record<string, string[]>;
  captions?: Record<string, string>;
  /** The section of the first project also tells of the second one, and shows its window. */
  tellsOf?: Record<string, string>;
}

export const LAYOUT: Record<Company, CompanyLayout> = {
  kickstarter: {
    layout: "low",
    opens: { exhibit: "kds", leads: "job" },
    jobSentence: 1,
    beside: { tokens: ["Design and engineering"], a11y: ["I tested"] },
  },
  humu: { layout: "turned", tellsOf: { library: "headings" } },
  unicycle: { layout: "high", opens: { exhibit: "slash", leads: "project" }, jobSentence: 1 },
  brightwheel: { layout: "low", opens: { exhibit: "tokens", leads: "project" }, beside: { library: ["changed", "I tested"] } },
  "clover-health": { layout: "turned", opens: { project: "enrollment" }, beside: { integrity: ["changed"] } },
  nerdwallet: { layout: "high", jobSentence: 1, beside: { grid: ["CSS Grid"] } },
  pagerduty: { layout: "low", opens: { exhibit: "invite", leads: "job" }, jobSentence: 1 },
  "hunters-alley": { layout: "turned", opens: { exhibit: "marketplace", leads: "job" } },
  "one-kings-lane": { layout: "high", jobSentence: 1, beside: { mobile: ["changed", "Older devices"] } },
  "food-network": {
    layout: "turned",
    opens: { exhibit: "watch", leads: "job" },
    beside: { video: ["Internet Explorer"] },
    captions: { video: "The six home pages." },
  },
  hgtv: { layout: "high", opens: { project: "front" }, beside: { front: ["I ran the HGTV"] } },
  "travel-channel": { layout: "turned", opens: { exhibit: "map", leads: "project" } },
  "cooking-channel": { layout: "low", opens: { project: "front" } },
  "diy-network": { layout: "high", opens: { project: "front" } },
  "great-american-country": { layout: "turned", opens: { exhibit: "tours", leads: "project" } },
};
