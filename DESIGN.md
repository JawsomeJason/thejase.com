---
version: alpha
name: thejase.com
description: "The design system of thejase.com: warm, pale paper, near-black text, and one light that makes all shades."
colors:
  primary: "{colors.text}"
  background: "#f1f0ef"
  text: "#161616"
  text-muted: "#4a4a4a"
  border: "#d3d2d1"
  brand: "{colors.background}"
  on-brand: "{colors.text}"
  logo: "{colors.on-brand}"
  hint: "#0b63e5"
  hint-edge: "#ffffff"
typography:
  page-title:
    fontFamily: Besley, Rockwell, serif
    fontSize: 104px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: -0.025em
  title:
    fontFamily: Besley, Rockwell, serif
    fontSize: 2.75rem
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.025em
  heading:
    fontFamily: Besley, Rockwell, serif
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.025em
  lead:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 1.25rem
    fontWeight: 400
    lineHeight: 1.4
  text:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 1rem
    fontWeight: 500
    lineHeight: 1.5
  note:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
  code:
    fontFamily: ui-monospace, monospace
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.4
  control:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 0.875rem
    fontWeight: 500
    lineHeight: 1.4286
rounded:
  md: 0.5rem
  lg: 1rem
  full: 99rem
  tile: 21.0816px
spacing:
  2xs: 0.25rem
  xs: 0.5rem
  sm: 0.75rem
  md: 1rem
  lg: 1.5rem
  xl: 2.5rem
  2xl: 4rem
  page: 32px
  frame: "{spacing.page}"
  gutter: 16px
  header: 64px
  row: 87.84px
  chapter: 135px
  topbar: "{spacing.header}"
motion:
  fast:
    duration: 150ms
    timingFunction: ease
  normal:
    duration: 200ms
  slow:
    duration: 500ms
components:
  button-primary:
    backgroundColor: "{colors.on-brand}"
    textColor: "{colors.brand}"
    typography: "{typography.control}"
    rounded: "{rounded.full}"
    height: 32px
    padding: 0 16px
  button-secondary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    typography: "{typography.control}"
    rounded: "{rounded.full}"
    height: 32px
    padding: 0 16px
  button-tertiary:
    textColor: "{colors.on-brand}"
    typography: "{typography.control}"
    rounded: "{rounded.full}"
    height: 32px
    padding: 0 12px
  tile:
    backgroundColor: "{colors.background}"
    rounded: "{rounded.tile}"
  field:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    typography: "{typography.text}"
    rounded: "{rounded.lg}"
    height: 48px
    padding: 12px 16px
---
# The design system of thejase.com

## Overview

thejase.com is a portfolio. A wall of tiles leads to one page for each company, and those pages hold working products.

The page is warm, pale paper with near-black text. It is calm, so that the colors of the companies stand out. Things that a reader can press stand a little out of the paper, and fields are pressed into it. One light makes all shades. It stands at the upper left, or it hangs at the pointer.

All values come from the CSS of the site. The same values are at https://thejase.com/design-system/tokens.json, and the pages at https://thejase.com/design-system/ show each part.

## Colors

The page uses one warm, pale paper, near-black and two grays. All other color comes from a company.

- **background** is the paper, and the text on a dark button.
- **text** is for text, icons and the focus ring. It is also the face of the main button, so `primary` points to it.
- **text-muted** is for captions and secondary text.
- **border** is for lines between rows and around a card.
- **brand** and **on-brand** belong together. `brand` is the color behind a component, and `on-brand` is the text and the lines on it. On a neutral page they are `background` and `text`. On the page of a company the attribute `data-brand` sets both.
- **hint** marks the places to press in an exhibit, and nothing else.

Two things lie on the paper of a neutral page, a light and a grain. The light multiplies the color of the paper and goes over the whole window. What is made of the paper has it too: the header, a button in the color of the paper, a field and a tile. A thing with a surface of its own, a photo and a logo keep their colors.

```css
background: radial-gradient(150% 135% at 10% -10%, #fffaf7, #fbf5f2 35%, #efe8e5 75%, #e6dedb) fixed, #f1f0ef;
background-blend-mode: multiply;
```

A grain of linen is one small picture that repeats, [`linen.webp`](https://github.com/JawsomeJason/thejase.com/blob/master/src/assets/paper/linen.webp), drawn 192px wide. Without the light and the grain, the paper is `background` alone. The page of a company is white and has neither.

Text needs a contrast of at least 4.5 to 1. Each control needs a mark, a label or a line with a contrast of at least 3 to 1. The relief does not count.

## Typography

- **Besley**, semibold, is for titles. The CSS calls it `Voice`.
- **Inter** is for everything else, in regular, medium and semibold.

Both are free typefaces, and Google Fonts has them.

A type style sets the typeface, the size, the line height and the weight together. Pick it by its job:

- `page-title` is the `<h1>` of a page of text. Its size follows the window: `clamp(2.5rem, 8vw, 6.5rem)`.
- `title` is a section, and `heading` is a card.
- `lead` is for the first lines under a title, and `text` is for paragraphs, lists and tables.
- `label` names a field, `note` is a caption, and `control` is for buttons.

A serif title has a letter spacing of `-0.025em`. A paragraph is at most 46rem wide. Use `text-wrap: balance` for a title and `text-wrap: pretty` for a paragraph.

On a company page, titles use the typeface of the company. All other text stays in Inter.

## Layout

The spacing step says how close two things belong together. The smaller the distance, the closer they are.

- Inside a component, use `2xs` to `lg`.
- Between two cards or two tiles, use `gutter`. At a width of up to 760 px it is 10px.
- Between two columns, use `xl`. Between two sections, use `2xl`.
- From the edge of the window to the content, use `page`: `round(clamp(1rem, 2.2vw, 2.5rem), 1px)`.

The parent sets the distance between its children with `gap`. An element has no margin of its own.

## Elevation & Depth

A thing has one of five reliefs. An `embossed` thing stands out of the paper, a `debossed` one is pressed into it, and a `flat` one has no shade. A part of a small thing is `swollen`, so the paper swells up softly under it. A strip is `raised`, so it lies on the paper like a sheet of its own. In the code this is the property `--thejase-relief`. No outline is drawn around an embossed thing. Its shades and a pale glow on the lit side make the edge.

The height of a thing is a number without a unit. A button and a control have 3, a small thing of Labs has 8, and a tile has 11. A higher thing has a longer and softer shade.

The light stands at 330 degrees, where 0 is the top and 90 is the right, and 45 degrees above the paper. So a shade falls down and to the right.

These shadows are for warm, pale paper. Use the whole list, because each layer has its own softness.

An embossed button:

```css
box-shadow: 1.71px 0px 1.9px -0.73px rgb(0 0 0 / 0.07),
  -1.71px 0px 1.9px -0.73px rgb(0 0 0 / 0.01),
  0px 1.71px 1.9px -0.73px rgb(0 0 0 / 0.02),
  0px -1.71px 1.9px -0.73px rgb(253 252 251 / 1),
  0.65px 1.76px 0.81px 0.87px rgb(0 0 0 / 0.12),
  0px 0px 7.5px 1.8px rgb(0 0 0 / 0.02);
```

The two `inset` layers are the edge of a thing in the color of the paper. A dark thing, such as `button-primary`, needs a stronger light edge inside, and the recipe makes it from the color of the thing.

A button while it is pressed uses the debossed shade, which lies inside the button as a hollow. While it is pressed, halve every offset and every blur of this list, and keep the colors:

```css
box-shadow: inset -1.52px 0px 1.47px 0.3px rgb(0 0 0 / 0),
  inset 1.52px 0px 1.47px 0.3px rgb(0 0 0 / 0.03),
  inset 0px -1.52px 1.47px 0.3px rgb(253 252 251 / 0.6),
  inset 0px 1.52px 1.47px 0.3px rgb(0 0 0 / 0),
  inset 1.46px 2.53px 1.54px 0px rgb(0 0 0 / 0.12),
  inset 0px 0px 7.5px 1.8px rgb(0 0 0 / 0.01);
```

A tile at rest, without the lamp:

```css
box-shadow: -3.85px -6.67px 19.8px 0px rgb(251 250 250 / 0.7),
  5.5px 9.53px 26.4px 0px rgb(58 65 96 / 0.21),
  6.28px 0px 6.95px -2.68px rgb(0 0 0 / 0.05),
  -6.28px 0px 6.95px -2.68px rgb(0 0 0 / 0.02),
  0px 6.28px 6.95px -2.68px rgb(0 0 0 / 0.02),
  0px -6.28px 6.95px -2.68px rgb(253 252 251 / 0.8),
  2.37px 6.44px 2.96px 3.19px rgb(0 0 0 / 0.07),
  0px 0px 27.5px 6.6px rgb(0 0 0 / 0.02);
```

A field, with the shade inside:

```css
box-shadow: inset 1.05px 2.34px 6px 0px rgb(58 65 96 / 0.2),
  inset 0px 0px 6.6px 0px rgb(58 65 96 / 0.2),
  inset 0px 0px 2.4px 0px rgb(58 65 96 / 0.07);
```

On a company color the shade is a deep tone of that color. The recipe is in [`relief.css`](https://github.com/JawsomeJason/thejase.com/blob/master/src/styles/aspects/relief.css). A component of this repository sets `--thejase-relief`, `--thejase-elevation`, `--thejase-surface` and `--thejase-sheet`, and never writes a shadow.

With a mouse, a lamp hangs at the pointer, 220px over the paper. It draws the shades of the tiles and the small things by the laws of light, and the shades of a button turn away from it. The lamp gives 36 percent of the light, and the room gives the rest. This needs a script and a graphics card. Without them the light stands still, and the shades are those of this file.

Text, photos and exhibits stay flat.

## Shapes

- `full` is for buttons.
- `tile` is for tiles and for the frame of an exhibit. It follows the window: `clamp(16px, calc(var(--thejase-spacing-row) * 0.24), 36px)`. There, `--thejase-spacing-row` is `clamp(56px, min(6.1vw, (100svh - var(--thejase-spacing-header) - 8 * var(--thejase-spacing-gutter)) / 8), 150px)`. The value in the front matter is the one for a window of 1440 by 900.
- `lg` is for cards, code and fields.
- `md` is for small parts.

A corner inside a corner has the same center. Subtract the distance between the two edges from the outer radius.

## Motion

A movement shows what happened or where a thing went.

- `fast` is for a color or a fade that answers the pointer.
- `normal` is for a small part that slides.
- `slow` is for one large thing that moves, or one page that becomes the next.

What goes to a place starts fast and slows down. This is the timing function of `normal` and `slow`:

```css
transition-timing-function: linear(0, 0.078, 0.234, 0.4, 0.547, 0.667, 0.76, 0.83, 0.881, 0.917, 0.943, 0.961, 0.973, 0.982, 0.988, 0.992, 0.995, 0.996, 1);
```

With `prefers-reduced-motion: reduce` the three durations are 0. Move `translate`, `scale` and `opacity`. Do not start a movement when the page loads.

## Voice & Content Strategy

- Write plain sentences, in the present tense, with one idea in each.
- Use sentence case for titles, buttons and labels.
- Start the label of a button with a verb, such as "Copy" or "Send". Add a second word when a word has two meanings, as in "View my resume".
- Say in words what is missing beside a form, and leave the button enabled.

## Components

### Button

A button is a target with a pill inside it. The target receives the press. It is 44px high, and 48px high in a window narrower than 900 px. The pill is what a reader sees. It is 32px high, centered in the target, and as wide as the target. The pill has the color, the radius and the shade, and the target has no background.

- `button-primary` is the main action, once on a page. Its pill has the color of the text with a quarter of the ground mixed in, and it is embossed.
- `button-secondary` has a shape that is visible at rest. Its pill has the color of the paper, and it is embossed. It has no border and no gray fill.
- `button-tertiary` is a quiet action. It is flat at rest. On hover and on focus it rises out of the ground, and it is embossed.

The pill of the first two does not change on hover. A press changes the shade of all three from embossed to debossed. The focus ring is 2px solid in the color of the text, 2px away from the pill. An icon is 20px wide and stands in front of the label. No button is disabled.

### Tile

A tile shows one company and links to its page. At rest it is the paper of the page with the logo of the company in its center, and the shade of a tile. It has no border and no text of its own. Its accessible name is the company, the role and the years. The wall gives it its width and height, and the space between two tiles is `gutter`. On hover and on focus it opens: the color of the company fills it and a picture of the site slides in. The focus ring follows its outline.

### Field

A field has a visible label above it. It is the paper of the page, pressed in, at least 48px high, with no border. The placeholder has the color `text-muted`.

## Do's and Don'ts

- Do use a token for each color, distance and size.
- Do let the relief show what a reader can press.
- Do keep every word and every link usable without a script and without the newest CSS.
- Don't show a state with color alone. Add text or a shape.
- Don't put the color of a company on a control of a neutral page, or on the color of another company.
- Don't name a class or a variant after a look. `primary` is a role, and "raised" is a look.
- Don't use an icon of another set than Lucide, a character or an emoji as an icon.
