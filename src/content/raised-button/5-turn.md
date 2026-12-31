---
part: turn
title: A turned button under a light that stays
says: Turn the place of the lamp back by the turn of the button.
turns: true
---
Turn the button with the slider. Then take this part out with the box **Use this part**. Now the light seems to turn along with the button.

A browser draws a shadow first and turns the element after that. So the shadow turns too. There are two sets of directions here. In **world space**, directions belong to the screen: up is the top of the window. In **local space**, they belong to the element: up is the top of the button, even when the button leans.

The lamp hangs in world space. A `box-shadow` is written in local space. So the button has to ask where the lamp hangs from its own point of view. If the button is turned 20 degrees to the right, the lamp stands 20 degrees farther to the left for it, at the same distance. The sine and the cosine of the turn give the two new numbers, `--_own-x` and `--_own-y`.

One property, `--thing-turn`, does both jobs. It turns the button, and the light takes it back. They cannot drift apart. The property is registered as an angle, so it can also move, and the light is right at each moment on the way.

The button knows only its own turn. Inside another thing that is turned too, its light would be wrong by the turn of that thing.
