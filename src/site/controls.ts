import words from "../content/controls.json" with { type: "json" };

interface Choices { values: Record<string, string>; first: string; allowsOwnColor?: true }
interface Range { min: number; max: number; step: number; first: number; unit?: string; motion?: true }
export type Playable = Choices | Range;

export const PLAYABLE: Record<string, Playable> = {
  "--thejase-color-background": { allowsOwnColor: true, first: "warm", values: { warm: "#f1f0ef", stone: "#ebe6e3", cool: "#e9ecf0", plain: "#ebebeb", rose: "#efebeb", rosy: "#fff9fb", white: "#ffffff" } },
  "--thejase-paper-grain": {
    first: "linen",
    values: { linen: "var(--thejase-paper-grain-linen)", tooth: "var(--thejase-paper-grain-tooth)", smooth: "none", flecks: "var(--thejase-paper-grain-flecks)", cotton: "var(--thejase-paper-grain-cotton)", pressed: "var(--thejase-paper-grain-pressed)", fine: "var(--thejase-paper-grain-fine)", laid: "var(--thejase-paper-grain-laid)" },
  },
  "--thejase-paper-hills": { first: "off", values: { off: "0", on: "1" } },
  "--thejase-paper-light": { first: "warm", values: { warm: "var(--thejase-paper-light-warm)", none: "none" } },
  "--thejase-lamp-height": { min: 120, max: 700, step: 10, first: 220, unit: "px" },
  "--thejase-lamp-size": { min: 2, max: 90, step: 2, first: 24, unit: "px" },
  "--thejase-lamp-share": { min: 0.1, max: 0.8, step: 0.02, first: 0.36, unit: "%" },
  "--thejase-lamp-fade": { min: 0, max: 1, step: 0.05, first: 1 },
  "--thejase-lamp-model": { first: "physical", values: { physical: "physical", drawn: "drawn" } },
  "--thejase-elevation-high": { min: 0, max: 20, step: 1, first: 11, unit: "px" },
  "--thejase-elevation-middle": { min: 0, max: 20, step: 1, first: 8, unit: "px" },
  "--thejase-elevation-low": { min: 0, max: 12, step: 1, first: 3, unit: "px" },
  "--thejase-edge-width": { min: 2, max: 16, step: 1, first: 11, unit: "px" },
  "--thejase-paper-share": { min: 0, max: 0.4, step: 0.05, first: 0.25, unit: "%" },
  "--thejase-lamp-fade-button": { min: 0, max: 1, step: 0.05, first: 0.4 },
  "--thejase-tertiary-rise": { first: "rises", values: { rises: "1", flat: "0" } },
  "--thejase-tertiary-lit": { first: "lit", values: { lit: "lit", unlit: "unlit" } },
  "--thejase-parallax-reach": { min: 0, max: 3, step: 0.1, first: 1 },
  "--thejase-pull-speed": { min: 0.2, max: 3, step: 0.1, first: 1 },
  "--thejase-foiled-shine": { min: 0, max: 1, step: 0.1, first: 1 },
  "--thejase-duration-slow": { min: 0, max: 3000, step: 100, first: 500, unit: "ms", motion: true },
  "--thejase-duration-hint": { min: 0, max: 5000, step: 100, first: 1300, unit: "ms" },
};

export const NOT_PLAYABLE: Record<string, string> = {
  "--thejase-light-azimuth": "The lamp sets it for each thing.",
  "--thejase-light-altitude": "The lamp has a height of its own.",
  "--thejase-light-height": "Only the drawn lamp reads it. The control of the height is for the real one.",
  "--thejase-light-over": "Only the drawn lamp reads it.",
  "--thejase-light-reach": "Only the drawn lamp reads it.",
  "--thejase-thing-turn": "It belongs to one thing.",
  "--thejase-hologram-shine": "It belongs to one word.",
  "--thejase-hologram-depth": "It belongs to one word.",
  "--thejase-hologram-grain": "It belongs to one word.",
  "--thejase-hologram-edge": "It belongs to one word.",
  "--thejase-paper-most": "The color of a company sets it, so that words stay readable.",
  "--thejase-formed-now": "It is for reading.",
  "--thejase-formed-print": "It belongs to one thing.",
  "--thejase-parallax-depth": "Each tile sets its own. The reach changes all of them.",
  "--thejase-parallax-spread": "Each tile sets its own. The reach changes all of them.",
  "--thejase-parallax-lean": "Each tile sets its own. The reach changes all of them.",
  "--thejase-parallax-far": "It is the camera of all layers, and the reach already changes what it sees.",
  "--thejase-parallax-shade": "Each tile sets its own.",
  "--thejase-foiled-strength": "It belongs to one place on the site. The shine changes all of them.",
};

export interface ChoiceWords { name: string; says: string }
export interface ControlWords {
  property: string;
  label: string;
  says: string;
  choices?: Record<string, ChoiceWords>;
  own?: ChoiceWords & { light: string; much: string; hue: string };
  /** Words for where a range stands: up to this number, these words. */
  stands?: [number, string][];
}
export interface GroupWords { name: string; rests: Record<string, string>; controls: ControlWords[] }

export const GROUPS = words.groups as unknown as GroupWords[];
export const PANEL_WORDS = words.panel;
export const PANEL_PAGE = "/design-system/frames/site-controls/panel/";
