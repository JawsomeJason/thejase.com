import words from "../content/controls.json" with { type: "json" };

interface Choices { values: Record<string, string>; first: string; allowsOwnColor?: true }
interface Range { min: number; max: number; step: number; first: number; unit?: string; motion?: true }
export type Playable = Choices | Range;

export const PLAYABLE: Record<string, Playable> = {
  "--thejase-color-background": { allowsOwnColor: true, first: "linen", values: { linen: "#f7e3ca", warm: "#f1f0ef", stone: "#ebe6e3", cool: "#e9ecf0", plain: "#ebebeb", rose: "#efebeb", rosy: "#fff9fb", white: "#ffffff" } },
  "--thejase-paper-grain": {
    first: "cloth",
    values: { cloth: "var(--thejase-paper-grain-cloth)", linen: "var(--thejase-paper-grain-linen)", tooth: "var(--thejase-paper-grain-tooth)", smooth: "none", flecks: "var(--thejase-paper-grain-flecks)", cotton: "var(--thejase-paper-grain-cotton)", pressed: "var(--thejase-paper-grain-pressed)", fine: "var(--thejase-paper-grain-fine)", laid: "var(--thejase-paper-grain-laid)" },
  },
  "--thejase-paper-hills": { first: "off", values: { off: "0", on: "1" } },
  "--thejase-paper-light": { first: "warm", values: { warm: "var(--thejase-paper-light-warm)", none: "none" } },
  "--thejase-light-lowest": { min: 17, max: 45, step: 1, first: 23, unit: "deg" },
  "--thejase-light-size": { min: 1, max: 20, step: 0.5, first: 9.5, unit: "deg" },
  "--thejase-light-share": { min: 0.1, max: 0.6, step: 0.02, first: 0.36, unit: "%" },
  "--thejase-elevation-high": { min: 0, max: 20, step: 1, first: 11, unit: "px" },
  "--thejase-elevation-middle": { min: 0, max: 20, step: 1, first: 8, unit: "px" },
  "--thejase-shape-button": { first: "dome", values: { dome: "dome", plateau: "plateau", plain: "plain" } },
  "--thejase-dome-height": { min: 1, max: 6, step: 0.1, first: 3.6, unit: "px" },
  "--thejase-dome-reach": { min: 0.5, max: 2, step: 0.05, first: 2, unit: "%" },
  "--thejase-dome-strength": { min: 0.4, max: 1.8, step: 0.05, first: 1.8, unit: "%" },
  "--thejase-edge-width": { min: 2, max: 16, step: 1, first: 11, unit: "px" },
  "--thejase-paper-share": { min: 0, max: 0.4, step: 0.05, first: 0.25, unit: "%" },
  "--thejase-tertiary-rise": { first: "rises", values: { rises: "1", flat: "0" } },
  "--thejase-stack-reach": { min: 0, max: 3, step: 0.1, first: 1 },
  "--thejase-pull-speed": { min: 0.2, max: 3, step: 0.1, first: 1 },
  "--thejase-finish-shine": { min: 0, max: 1, step: 0.1, first: 1 },
  "--thejase-duration-slow": { min: 0, max: 3000, step: 100, first: 500, unit: "ms", motion: true },
  "--thejase-duration-hint": { min: 0, max: 5000, step: 100, first: 1300, unit: "ms" },
};

export const NOT_PLAYABLE: Record<string, string> = {
  "--thejase-light-azimuth": "The sun sets it for each thing.",
  "--thejase-light-altitude": "The sun sets it for each thing.",
  "--thejase-light-color": "It belongs to the hour.",
  "--thejase-paper-weave": "It belongs to the cloth, so that the threads in a logo are those of the paper.",
  "--thejase-shade-warmth": "Its whole range changes a shade by one step of 255, so nobody would see it move.",
  "--thejase-ground-apart": "The color of a company sets it, so that words stay readable.",
  "--thejase-label-apart": "The color of a company sets it, so that words stay readable.",
  "--thejase-thing-turn": "It belongs to one thing.",
  "--thejase-hologram-shine": "It belongs to one word.",
  "--thejase-hologram-depth": "It belongs to one word.",
  "--thejase-hologram-grain": "It belongs to one word.",
  "--thejase-hologram-edge": "It belongs to one word.",
  "--thejase-paper-most": "The color of a company sets it, so that words stay readable.",
  "--thejase-relief-now": "It is for reading.",
  "--thejase-relief-print": "It belongs to one thing.",
  "--thejase-stack-depth": "Each tile sets its own. The reach changes all of them.",
  "--thejase-stack-spread": "Each tile sets its own. The reach changes all of them.",
  "--thejase-stack-lean": "Each tile sets its own. The reach changes all of them.",
  "--thejase-stack-far": "It is the camera of all layers, and the reach already changes what it sees.",
  "--thejase-stack-shade": "Each tile sets its own.",
  "--thejase-finish-strength": "It belongs to one place on the site. The shine changes all of them.",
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
