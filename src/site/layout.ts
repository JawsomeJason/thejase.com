import type { Company } from "./words.ts";

type Layout = "low" | "high" | "turned";

interface CompanyLayout {
  /** low: words left, a low block of color. high: words left, a high block. turned: words right. No two neighbors the same. */
  layout: Layout;
  /** Which sentence of the job leads, when it is not the first. */
  jobSentence?: number;
}

export const LAYOUT: Record<Company, CompanyLayout> = {
  pagerduty: { layout: "low", jobSentence: 1 },
};
