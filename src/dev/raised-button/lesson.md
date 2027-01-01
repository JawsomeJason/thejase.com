---
# The words of the lesson. `pnpm dev` shows each change at /labs/raised-button/ as soon as the file is saved.
# Keep the headings with two and three # and the number of points under Controls and Numbers.
intro: A button that light and shade draw. Drag the light over it, and press it.
useThisPart: Takes the code beside it out of the running button.
publicLesson: The lesson on the public site
colors:
  humu: Humu orange
  hgtv: HGTV teal
  kickstarter: Kickstarter green
  brightwheel: Brightwheel violet
  pagerduty: PagerDuty green
  travel-channel: Travel Channel blue
---

## One surface

The button in the frame has no edge yet. Its surface and the paper behind it have the same color, and light has to draw every edge. This style is called neumorphism.

The markup is a plain `<button class="raised-button" type="button">Press</button>` in a `<div class="light-scene">`, which says where the light stands. The yellow dot and the script only move the light in this lesson. Leave them out on a page of your own.

**The paper is not white.** The side of the button that faces the light has to be lighter than the paper, and nothing is lighter than white.

All of it stands in cascade layers, so any CSS of yours outside of a layer wins over it. A plain `button { background: … }` is enough to hide the effect.

The surface is painted on `::before`, a box that the browser adds inside the button. Step 4 needs that box. Its `box-shadow` has five empty places, and the later steps fill them.

### In the frame

The button has the color of the paper, so only its word shows.

## A light that stands somewhere

Drag the light between the buttons. Each shade points away from it, so the left button and the right one throw theirs to opposite sides. The numbers under the frame say where each shade falls, read from its `box-shadow`: 0° is up, and 90° is to the right. Now take out the box **Each button asks for itself**. All three numbers become the same.

Most recipes for this style fix one angle for the whole page. Here the light has a place, `--light-x` and `--light-y`, in px from the middle of the scene. A button that does not stand in the middle says so with `--button-x` and `--button-y`. From the way between them it works out two things:

- **The side.** The way to the light, divided by its length, is an arrow of the length 1.
- **The slant.** Light from straight above has the slant 0. The farther the light is to the side, the larger the slant gets, up to 0.89, and there it stays. `--light-rise` is the distance at which the light comes at 45 degrees.

`--_x` and `--_y` are both in one: an arrow toward the light, as long as the light is slanting. Every shadow that has a side takes its offset from it.

**No real light does this.** The sun is so far away that it shines from the same side everywhere. A lamp has a place, but what lies far from it gets dark. This light has a place and never gets weaker, so the shadows follow the mouse and the far corner of a window stays readable.

**Where to write the direction.** The file has no script for `--button-x` and `--button-y`, so a layout that moves has to tell each button its new place. On this site a script writes it on each button that can be seen, and never on `<html>`. We tried both on a page with a keyboard of more than a hundred keys, in a processor slowed four times. A frame took 26 ms with the first way and 446 ms with the second, because there the browser works out the style of the whole page again.

The button throws only a small shade so far. It is about 5 px long at most, which fits a thing that stands 3.6 px high. It is pale, because light from the rest of the room falls on the paper too.

### In the frame

Three buttons ask the same light for their own direction.

### Controls

- **Each button asks for itself.** Out: all three take the direction of the one in the middle, as buttons do that share one --angle for the whole page.

### Numbers

- Left shade
- Middle shade
- Right shade

## A dome from three shadows

Take out one box after the other and watch the button. Each of the three shadows draws one part of it: the steep foot, the side toward the light, and the side away from it.

Two shapes stand on the pages of this site. The tiles are plateaus: a slope, a sharp rim and a flat top. The buttons are domes: steep at the foot, and round all the way to the middle.

![Two shapes from the side. The plateau climbs faster and faster to a sharp rim and is flat on top. The dome climbs steeply at the foot and is round all the way.](/two-shapes)

On a plateau the light changes only at the rim, so a few thin shadows outside of it are enough. On a dome it changes everywhere, so the shadows lie inside. `inset` does that, and a large blur makes them run up to the middle.

The offsets come from `--_x` and `--_y` of step 2. The other numbers are fitted. A program worked out the light on the curve above, then moved the numbers until the shadows gave the same picture, and we rounded them for this file. The program used a button 32 px high. The one in this file is 44 px high, and the numbers still look right there. A much higher one needs larger offsets and blurs, which you can find by eye when you keep the three jobs apart.

**A light side needs room.** `--_bright` is a much lighter copy of the button color, and it stops at white. On this paper it is white already. On white paper there would be nothing to see.

### In the frame

Each box takes one shadow out of the running button.

### Controls

- **The foot.** A thin dark line all the way round, where the dome is steepest.
- **The side toward the light.** An inset shadow in a light color. It is moved toward the light, and more the more slanting the light comes.
- **The side away from it.** An inset shadow in a dark color, on the other side.

## A press goes four times as deep

Move the slider to 1. The hollow is now as deep as the button was high, and so faint that you can hardly tell it from a dome. A hollow with the light above is dark at the top and light at the bottom, and so is a dome with the light below. At 4 it reads as pressed. The shadows keep their places and only get stronger. `--_depth` says how strong, as a height in px without a unit: 3.6 for the button at rest, and -14.4 for the press.

**The state is one word.** `--relief` is raised, pressed or flat. A press sets it, and so can a switch that is on or a rule of your own. The shadows and the color of step 5 follow the word.

**Why `::before` draws the surface.** `@container style(--relief: pressed)` asks for a property of a container and styles what is inside. An element is never inside itself, so a button cannot ask for its own word this way. Its `::before` can.

**Why the word needs a number too.** There is nothing between two words, so a browser cannot move from one to the other. It can move from 3.6 to -14.4, once `@property` has told it that the depth is a number. Above 0 the dome shows, and below 0 the hollow.

A browser without style queries keeps the first value of `--_depth`. Its button stands out and does not go in.

### In the frame

The button is held down. Move the slider and watch when it stops to look pressed.

### Controls

- **Times as deep.** How deep the hollow is, in heights of the button. At 1 it is as deep as the button was high.

### Numbers

- Depth in px

## The color fails at the words first

A flat button has one contrast. A dome has a light side and a dark side, and your words stand on both. Look at the two numbers, then move the light around the button. WCAG asks for 4.5 to 1 for words of this size.

**Too dark.** Choose Humu orange, hold the button down, and take this part out with **Use this part**. The flat color passes, and the hollow falls under 4.5, because its words are dark and the hollow is too. Put the part back, and they hold.

**Too light.** Let go and choose HGTV teal. Now a button at rest fails, on the side that faces the light: its words are white, and the light makes the teal paler. Move the slider until the number holds.

There are two cures. You can make the shadows weaker, and then nobody sees the button. Or you can move the surface away from the words: `color-mix()` adds a little white under dark words, or a little black under light ones, and `--_other` finds out which. A button at rest gets what you set with the slider, and it begins at 0. A pressed one gets 20 percent more than that, since it needs it most.

So measure the words after the light is on the button, in each state, and with the light on the bad side. A contrast tool that gets the color of the words and the color of the button knows nothing of the shadow between them.

### In the frame

Choose a color. The page measures the words on the button that it has just drawn.

### Controls

- **Color.** The button takes the color of a company from this site.
- **Away from the words.** How much white or black the surface takes, away from the color of the words. 0.1 is 10 percent.
- **Hold it down.** Keeps the button pressed, so that you can read its numbers.

### Numbers

- Worst place behind the words
- Same color without any shadow

## A turned button under a light that stays

Turn the button, then take this part out with **Use this part**. The light now turns along with the button, because a browser draws a shadow first and turns the element after that.

So the button has to ask where the light stands from its own point of view. If it leans 20 degrees to the right, the light stands 20 degrees farther to the left for it. The sine and the cosine of the turn give the two new numbers.

One property, `--thing-turn`, does both jobs: it turns the button, and the light takes it back. They cannot drift apart. The button knows only its own turn, so inside another turned thing its light is wrong by the turn of that thing.

### In the frame

The light keeps its place while the button turns.

### Controls

- **Turn the button.** Turns the button and nothing else.

## An edge for people who see no shade

Some people let their system choose the colors of every page, because they need a strong contrast. CSS calls this **forced colors**. The browser then removes every `box-shadow`. This button is made of shadows only, so nothing is left of it except its word.

The frame shows that mode. Take the part out, and only the word is left. The hollow is a shadow too, so a pressed button takes the color that the system gives to a selected thing. That rule asks for `:active` and `aria-pressed`, because the button itself cannot ask for its own word. The border also comes when somebody asks for more contrast.

### In the frame

Some visitors never see a shadow, so the button gets a border for them.

## Where this look fails

**It can look inside out.** All buttons in these frames are raised. In the second one the light stands below, and many people see a button that is pressed in. People expect light from above, and a photo of a hill turned upside down looks like a crater for the same reason. This site lets the light follow your mouse everywhere, and pays this price. So a button that stays pressed also has to say so with `aria-pressed`, and the look may never be the only sign.

**It is hard to find.** Soft shadows on light paper have very little contrast. WCAG asks for 3 to 1 where a person needs a shape to find a control. A button with a clear word is found by its word. The third frame has no word, and only the shade is left. Give such a button a border, as in the last one.

### In the frame

Two faults that no better shadow repairs.
