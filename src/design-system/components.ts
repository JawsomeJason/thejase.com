export const COMPONENTS = {
  breadcrumb: "components/Breadcrumb.astro",
  button: "components/Button.astro",
  "contact-form": "components/ContactForm.astro",
  "film-player": "components/FilmPlayer.astro",
  footer: "components/Footer.astro",
  masthead: "components/Masthead.astro",
  page: "components/Page.astro",
  pager: "components/Pager.astro",
  section: "components/company/Section.astro",
  "site-controls": "components/SiteControls.astro",
  tile: "components/wall/Tile.astro",
} as const;

export const PART_OF = {
  "components/ControlPanel.astro": "site-controls",
  "components/Lesson.astro": "page",
  "components/LoadAhead.astro": "page",
  "components/PageMeta.astro": "page",
  "components/SiteHead.astro": "page",
  "components/SiteMenu.astro": "masthead",
  "components/Strip.astro": "pager",
  "components/company/AddressBar.astro": "section",
  "components/company/Play.astro": "section",
  "components/wall/Ground.astro": "tile",
  "components/wall/Later.astro": "tile",
} as const satisfies Record<string, keyof typeof COMPONENTS>;
