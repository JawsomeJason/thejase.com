export const PLANS = [
  {
    name: "Clover Health Choice (PPO)",
    price: "$0 / month",
    about: "A flexible and affordable plan with the same copays in- or out-of-network and a $0 monthly premium.",
  },
  {
    name: "Clover Health Choice Value (PPO)",
    price: "$37.20 / month",
    about: "A flexible plan with the same low copays in- or out-of-network. Best for people who receive a low-income subsidy.",
  },
  {
    name: "Clover Health Value (HMO)",
    price: "$37.20 / month",
    about: "A plan with comprehensive dental coverage, transportation to medical appointments, and low copays. Best for people who receive a low-income subsidy.",
  },
  {
    name: "Clover Health Classic (HMO)",
    price: "$0 / month",
    about: "An affordable plan with comprehensive dental coverage and transportation to medical appointments for a $0 monthly premium.",
  },
];

const ALL = PLANS.map(() => true);

/** Each benefit, and for each plan in order whether the plan has it. */
export const BENEFITS = [
  { name: "Routine dental exams and cleanings", about: "Includes 2 exams, 2 cleanings, and 1 X-Ray per year.", has: ALL },
  { name: "Comprehensive dental", about: "A yearly allowance for dentures, fillings, crowns, and more.", has: [false, false, true, true] },
  { name: "Routine vision exams", about: "Includes 1 exam plus a $100 allowance for glasses or contacts.", has: ALL },
  { name: "Routine hearing exams", about: "Includes 1 exam through a TruHearing audiologist plus hearing aids for a $699 or $999 copay.", has: ALL },
  { name: "Gym membership", about: "Get access to over 13,000 fitness centers though SilverSneakers®.", has: ALL },
  { name: "24/7 doctor visits", about: "Speak to a board-certified doctor by phone, web, or mobile app.", has: ALL },
];
