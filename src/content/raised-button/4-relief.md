---
part: relief
title: One word for the state, one number for the depth
says: The state is a word that anybody can set. The depth is a number that can move.
---
Press the button and hold it. The shade moves from the paper into the button, and the button becomes a hollow.

The state is one word in one property, `--relief`. **Embossed** means that the thing stands out of the paper, **debossed** means that it is pressed in, and **flat** means that it does neither. Flat needs no rule for its depth, because the depth begins at 0. A press sets debossed. So can a switch that is on, a rule such as `.locked .lamp-button`, or one line of your own. None of them needs to know what a shadow looks like.

**Why the word does not style the button.** `@container style(--relief: debossed)` asks a question about a container, and it styles what is inside that container. An element is never inside itself. If it could answer its own question, a rule could change the state that switched the rule on, and it would never end. So an element cannot ask for its own state this way.

Its `::before` can. The browser counts the button as the container of its `::before`. No circle can start there, because nothing that you set on `::before` changes the button.

There is also a newer way, the function `if(style())`. An element may ask itself with it, because the answer goes into one property only, and the browser refuses a circle there. The table below shows that not every browser has it, so this button does without it.

**Why a press needs a number.** A browser cannot move from one word to another. There is nothing between embossed and debossed. There is something between 6 and -6. So the word sets `--_depth`, and the depth moves. `@property` tells the browser that the depth is a number. Without that line, the browser treats it as text, and it jumps.

Every shadow is worked out from the depth. Above 0, the shadows lie outside, on the paper. Below 0, others lie inside: this is what `inset` does. The walls of a hollow look inward, so its left wall faces right. That is why the inner shadows can take the same four colors. A fifth inner shadow is the shade that the rim throws into the hollow. At 0 there is none. A browser cannot turn an outer shadow into an inner one, but it can shrink one to nothing and let the other grow. If you let go half-way, the depth turns round where it is.

`inherits: false` keeps the state on its own element. A raised button inside a pressed panel stays raised.

With the keyboard, a held Space key shows the press in Chromium and WebKit, and not in Firefox. The Enter key shows no press in any of them. The black ring of the focus is there in each case.
