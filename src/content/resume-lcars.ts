import type { Company } from "../site/words.ts";

export const page = {
  title: "Resume in LCARS | Jason T. Featheringham",
  description: "The resume of Jason T. Featheringham, a front-end and design systems engineer, laid out like a control panel.",
};

export const name = "Jason T. Featheringham";

export const sections = {
  work: { code: "WE-10", title: "Work Experience" },
  skills: { code: "TS-10", title: "Technical Skills" },
  education: { code: "ED-01", title: "Education" },
  contact: "Contact",
};

interface Link {
  text: string;
  href: string;
}

interface Job {
  company: string;
  href?: string;
  role: string;
  promotionNote?: string;
  work: (string | [before: string, link: Link, after: string])[];
  networks?: { name: string; page: Company; logoPoints: number }[];
}

export const jobs: Job[] = [
  {
    company: "Independent",
    role: "Frontend & Design Systems Engineer",
    work: ["Built a web app that works offline from a single file, in plain JavaScript and CSS."],
  },
  {
    company: "Kickstarter",
    href: "/kickstarter/",
    role: "Senior Front-End Engineer",
    work: [
      "Owned the Kickstarter Design System, from its first component to 55, on about 80% of pages.",
      "Connected Figma to Tailwind with Design and Product, so design and code match.",
      "Audited ARIA and built in focus handling, while accessibility issues fell 86% in axe reports.",
      [
        "Built marketing pages with designers, most recently ",
        { text: "kickstarter.com/shopify", href: "https://www.kickstarter.com/shopify" },
        ".",
      ],
    ],
  },
  {
    company: "Humu",
    href: "/humu/",
    role: "Senior Front-End Engineer",
    work: [
      "Helped build a library of about 50 components on Material UI, used by 15 or more engineers.",
      "Mentored 12 engineers, as the department’s lead for CSS and accessibility standards.",
    ],
  },
  {
    company: "Unicycle",
    href: "/unicycle/",
    role: "Senior Front-End Engineer",
    work: [
      "Split large features into pieces several people could build at once, as technical lead.",
      "Set the team’s standards for CSS, accessibility and site architecture.",
    ],
  },
  {
    company: "Brightwheel",
    href: "/brightwheel/",
    role: "Lead Front-End Engineer",
    work: [
      "Led the component library, and put color and type values into the editor’s autocomplete.",
    ],
  },
  {
    company: "Clover Health",
    href: "/clover-health/",
    role: "Senior Front-End Engineer",
    work: [
      "Defined the screens for Payment Integrity. The money recovered rose over 300% year over year.",
      "Helped split the interface into components that several Clover products shared.",
    ],
  },
  {
    company: "NerdWallet",
    href: "/nerdwallet/",
    role: "Senior UX Engineer",
    work: [
      "Rebuilt the banking marketplace to fit any screen, and introduced the CSS Grid standards.",
    ],
  },
  {
    company: "PagerDuty",
    href: "/pagerduty/",
    role: "UX Engineer",
    work: [
      "Rebuilt the invite form for the keyboard. Users added per session rose about 240%.",
      "Owned the app’s CSS and improved accessibility in on-call scheduling and user management.",
    ],
  },
  {
    company: "One Kings Lane",
    href: "/one-kings-lane/",
    role: "Lead Front-End Engineer",
    work: ["Led the front end of Hunters Alley, and built the mobile storefront alone."],
  },
  {
    company: "Scripps Networks",
    role: "Manager, Front-End Engineering",
    promotionNote: "manager from Jun 2010",
    work: [],
    networks: [
      { name: "Food Network", page: "food-network", logoPoints: 20 },
      { name: "HGTV", page: "hgtv", logoPoints: 36 },
      { name: "Travel Channel", page: "travel-channel", logoPoints: 38 },
      { name: "Cooking Channel", page: "cooking-channel", logoPoints: 64 },
      { name: "DIY Network", page: "diy-network", logoPoints: 30 },
      { name: "Great American Country", page: "great-american-country", logoPoints: 43 },
    ],
  },
];

export const skills = [
  { name: "Accessibility", level: 10, core: true },
  { name: "Design Systems", level: 10, core: true },
  { name: "Adobe Creative Cloud", level: 7 },
  { name: "React", level: 9 },
  { name: "CSS / Sass", level: 10, core: true },
  { name: "Responsive Design", level: 10, core: true },
  { name: "HTML5", level: 10, core: true },
  { name: "Scrum / Agile", level: 8 },
  { name: "JavaScript", level: 10, core: true },
  { name: "Figma", level: 7 },
];

export const contacts = [
  { label: "Mail", text: "Send a note", href: "/contact/" },
  { label: "In", text: "LinkedIn", href: "https://www.linkedin.com/in/thejase/" },
  { label: "WWW", text: "thejase.com", href: "/" },
  { label: "Git", text: "JawsomeJason", href: "https://github.com/JawsomeJason" },
  { label: "Exp", text: "15+ years" },
];

export const education = { title: "B.S., Computer Science", detail: "University of Tennessee, Knoxville" };
