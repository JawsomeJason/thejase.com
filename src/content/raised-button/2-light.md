---
part: light
title: A lamp with a place
says: Two numbers say where the lamp hangs, and the shade follows from them.
---
Drag the lamp. The shade falls on the side away from it. The farther you take the lamp, the longer the shade gets. Right over the button there is nearly none.

A direction is not enough for this. The lamp has a place: `--lamp-x` px to the right of the middle of the button, `--lamp-y` px below it, and `--lamp-height` px above the paper. The shade is as long as the button is high, times the distance of the lamp to the side, divided by the height of the lamp. A lamp at 110 px to the side and 220 px up throws a shade of half the height of the button.

`--elevation` is the height of the button. Every length is multiplied by it, so a higher button throws a longer shade.

**The edge of the shade is soft because the lamp has a size.** Beside the shade there is a strip from which you see only a part of the lamp. A larger lamp makes a wider strip, and so does a higher button. This lamp is small and the button is low, so the strip is less than one pixel wide.

**The shade is not black.** The lamp gives 36 percent of the light under it, and the rest comes from the walls and the ceiling. In the shade that rest is left. The power 0.42 turns an amount of light into the numbers of a screen, because a screen does not count light evenly.

The light of a lamp gets weaker with the distance. `--lamp-fade` says how fast: 1 is nature, and 0 is not at all. The button uses 0.4, so that the light still reaches it when the lamp is far away.

The code already asks for `--_depth` and `--_own-x`. Neither exists yet, so `var()` takes the second value in its brackets: the full height, and the plain place of the lamp. Steps 4 and 5 bring them.
