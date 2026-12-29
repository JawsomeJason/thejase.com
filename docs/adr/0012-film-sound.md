---
status: proposed
date: 2026-12-27
decision-makers: Jason
---

# 0012 - A film starts muted, and the reader turns the sound on

## Context and Problem Statement

Some films gain from sound. When may a film play it?

## Decision Drivers

- Sound can add to a film of a product.
- A film loop must have no gap and no click in Safari.

## Considered Options

- Films without sound.
- Sound from the film file
- Sound from a second file beside the muted film

## Decision Outcome

Chosen option: "Sound from a second file beside the muted film", because a film with its own sound does not loop cleanly in WebKit. WebKit is the engine of Safari.

The rules:

- When half of a film is in view, it starts to play. It starts muted.
- The film plays sound only after the reader turns the sound on.
- If the reader asks for reduced motion, the film waits for a press.
- A film without sound has no sound button.

### Consequences

- Good, because no page makes a noise that the reader did not ask for.
- Good, because the loop has no gap and no click in Playwright WebKit, Chromium and Firefox.
- Bad, because the player must keep two files in step.
- Bad, because the tests used Playwright browsers. Nobody tested Safari or a real phone.

### Confirmation

Each video tag has `muted`. The command prints nothing.

```sh
grep -rhoE '<video[^>]*>' src/components src/exhibits --include='*.astro' --include='*.html' | grep -v ' muted'
```

To check the sound, open a page with a film. Make sure that it is silent until you press the sound button.
