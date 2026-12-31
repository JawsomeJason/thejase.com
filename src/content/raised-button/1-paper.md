---
part: paper
title: One surface
says: The button has the color of the paper, so only its word shows.
---
The button in the picture has no edge yet. Its surface and the paper behind it are the same color. In this style, called neumorphism, a control looks like a part of the page that was pushed up from behind. Light and shade have to draw every edge.

The markup is a plain `<button class="lamp-button" type="button">Press</button>` inside `<div class="lamp-scene">`. The lamp is there for you to play with: two sliders that you do not see, and a script that sets `--lamp-x` and `--lamp-y`. A button on a page of your own needs neither.

The paper is nearly white, but not white. A lamp that hangs farther to the side than this frame allows makes the near side of the button lighter than the paper, and nothing is lighter than white.

The surface is not painted on the button itself. It is painted on `::before`, a box that the browser adds inside the button. Step 4 needs that box. Its `box-shadow` has three empty places, `var(--_edge, 0 0 #0000)` and so on. The later steps fill them, and an empty place draws nothing.

Each step from 1 to 6 is one cascade layer. The file begins with `@layer paper, light, edge, relief, turn, borders;`, and a later layer wins over an earlier one.

The scene also says where the lamp hangs, how large it is and how much of the light it gives. Nothing reads these numbers yet. The button already turns by `--thing-turn`, which is 0 until step 5.
