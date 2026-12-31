---
part: edge
title: An edge that swells up
says: The paper rises slowly at first, then steeply to a crisp rim.
---
Drag the lamp over the middle of the button. All four sides get a little darker, and none of them shines. Now drag it away. The side that faces the lamp loses most of its shade and nearly melts into the paper, and the far side gets dark.

Think of the paper as one sheet with something under it. It begins to rise beside the button, slowly at first and then faster, up to a sharp rim:

<svg viewBox="0 0 360 104" role="img" aria-label="The paper from the side: flat, then a soft foot, then a steep and crisp rim, then the flat top of the button" style="display:block;inline-size:100%;margin-block:0 1em"><path d="M0 70H60L70 69.4 80 68.6 90 67.6 100 66.4 110 65.0 120 63.1 130 60.9 140 58.1 150 54.6 160 50.3 170 45.0 180 38.3 190 30.1 200 20.0H360" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><g fill="currentColor" font-size="13"><text x="0" y="92">paper</text><text x="76" y="92">soft foot</text><text x="206" y="58">crisp rim</text><text x="290" y="14">button</text></g></svg>

A slope gets more light when it turns to the lamp, and less when it turns away. The slope looks to four sides, so there are four amounts of light. Each one adds the light of the room and the part of the lamp that lands on that side. `max(0, …)` stands there because a side that is turned away gets nothing from the lamp, and never less than nothing.

Four shadows draw the four sides. Each has the color of the paper, made lighter or darker by its own light. Here the light changes the lightness of `oklch()`, which follows the cube root of the light. The shade of step 2 is black that you can partly see through, and that needs the power 0.42. The blur makes the soft foot. The button lies on top and cuts the blur off, and that is the crisp rim.

The usual recipe for this style has one light shadow and one dark shadow. With it, a side of the button would shine even with the lamp right above it. A real edge cannot do that.

`--edge-width` is the width of the edge for a thing that stands 11 high. A lower thing has a narrower edge, so a button that stands 6 high has one of 6 px.
