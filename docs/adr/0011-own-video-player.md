---
status: proposed
date: 2026-12-27
decision-makers: Jason
---

# 0011 - The site has its own video player

## Context and Problem Statement

The company pages show short films. Which controls does a reader use?

## Decision Drivers

- A new reader must find play, sound and the timeline at once.
- The controls must work with a keyboard, a screen reader and a finger.
- A reader without JavaScript must still be able to play a film.

## Considered Options

- The controls of the browser
- Own player with controls in the picture
- Own player with the caption as the controls
- Own player with one large handle
- Own player with a named step for each moment

## Decision Outcome

Chosen option: "Own player with controls in the picture", because a reader finds play, sound and the timeline where other players have them. The title and the description stand inside the picture too.

Without JavaScript, the controls of the browser show.

### Consequences

- Good, because the player looks like part of the site.
- Good, because several films can share one timeline.
- Bad, because the site must maintain the player code.
- Bad, because the controls cover part of the picture while they show.

### Confirmation

Each page that has a video with controls has the player too. The command prints nothing.

```sh
grep -l '<video controls' src/exhibits/*/*/markup.html | xargs grep -L 'data-player'
```

No company page has a video with controls today. The player is a decision for the first one that does.

## Pros and Cons of the Options

### The controls of the browser

- Good, because they need no code.
- Bad, because they do not look the same in each browser.

### The caption as the controls

- Bad, because it takes about 170 px under the film, and 250 px on a phone.

### One large handle

- Bad, because it takes 128 px under the film.

### A named step for each moment

- Bad, because it takes almost the whole height of a phone.
