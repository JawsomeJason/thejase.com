---
name: web-film
description: Makes a short looping film out of a web page, and finds or renders the footage that goes in it. Use when a page needs a film of a site in use, when a screen recording looks cheap, when a film needs its own cut for phones, when stock or Blender footage has to go on a page, and when web video files come out soft, heavy or jumpy at the loop. Reach for it even when the ask is only "record this page". For sound on the film, use film-sound.
---

# Web film

These are notes on making a film of five to fifteen seconds that shows a website in use, and that loops at the top of a page. They assume that you can change the page you're filming, or at least a copy of it.

A screen recording of the page isn't good enough for this. You can't zoom into it, the pointer wobbles, and if you want to change one cut you have to record all of it again. I draw the film frame by frame from HTML.

## Plan it first

Write a short list of the shots before you build anything, with what happens in each one and why the next one follows. I made one film where somebody looks for a recipe and cooks it, and another that only showed nice views of several sites, and the second one was weaker when I looked at both again. Keep it plain, though. In the first version somebody mistyped the search and corrected it, which I thought was a nice human detail, and the first viewer only wondered what the misspelling was for.

Then work out how close the camera gets, because that decides how large your images have to be. My first attempt zoomed in on a normal page and all the close-ups were blurry. Text and SVG are drawn fresh at any size, but a photo should never be shown larger than its own pixels. If the camera has to go closer than that, fade the photo out or keep it out of the frame.

The last frame has to lead back into the first. The easiest way is to end on the page where you started. In mine the pointer clicks on the logo and the home page comes back.

If you need footage in the film as well, read [references/footage.md](references/footage.md) before you start, mainly because of the licenses.

## Building it

I used [HyperFrames](https://github.com/heygen-com/hyperframes) 0.10.79, which opens an HTML page in a headless browser and takes a picture of every frame. It's under the Apache 2.0 license. Remotion produced the same picture and was a bit faster in my test, but you have to write the film in React, and it's only free for companies with up to 3 employees. You can also do it with Playwright and a loop that takes screenshots.

```sh
npm i hyperframes@0.10.79 gsap
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1
npx hyperframes snapshot --at 0,1.2,4.98 --no-end --output ../out/snap
npx hyperframes render --fps 60 --crf 12 --output ../out/wide.mp4
npx hyperframes render -c phone.html --fps 60 --crf 12 --output ../out/phone.mp4
```

Write the whole film as one function, `render(t)`, that sets everything on the page for a given time and doesn't remember anything from the previous frame. HyperFrames expects a GSAP timeline, so give it one with a single tween that counts from 0 to the end:

```html
<div id="root" data-composition-id="main" data-start="0" data-duration="5" data-width="2560" data-height="1440">
```

```js
const head = { t: 0 };
const film = gsap.timeline({ paused: true });
film.to(head, { t: 5, duration: 5, ease: "none", onUpdate: () => render(head.t) });
render(0);
window.__timelines = { main: film };
```

This makes it possible to check a single frame without rendering the rest, and you can print the exact time of every click and cut for whoever makes the sound.

For the camera, keep the point of the page that's in the middle of the picture and a zoom factor, and place the page from those. Interpolating them the obvious way makes the target drift sideways while you zoom, so do it like this:

```js
const zoom = from.zoom * (to.zoom / from.zoom) ** p;
const q = to.zoom === from.zoom ? p : (1 / from.zoom - 1 / zoom) / (1 / from.zoom - 1 / to.zoom);
const x = from.x + (to.x - from.x) * q; // and y in the same way
```

For easing I ended up with a GSAP `CustomEase` of `0.62,0,0.08,1` for the camera and `0.5,0,0.15,1` for the pointer.

Make a separate version for phones (I use 1080 by 1350) from the same code with its own camera positions. If you crop the wide one, the thing that matters is often outside of the picture. The phone version shouldn't have a mouse pointer either; show a soft round mark where somebody taps.

## Encoding

You need AV1, HEVC and H.264 for each size. The keyframe every 30 frames costs a little space, but without it the film can't jump to a position quickly.

```sh
common="-an -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart"
ffmpeg -i wide.mp4 $common -c:v libsvtav1 -preset 4 -crf 54 -g 30 film.av1.mp4
ffmpeg -i wide.mp4 $common -c:v libx265 -preset slow -crf 31 -tag:v hvc1 -x265-params keyint=30:min-keyint=1:aq-mode=3 film.hevc.mp4
ffmpeg -i wide.mp4 $common -c:v libx264 -preset slow -crf 28 -g 30 -profile:v high film.mp4
ffmpeg -i film.mp4 -frames:v 1 -q:v 2 film.jpg
```

(In zsh you have to write `${=common}`.) The CRF values depend on the film. Start with these and compare the result with the original; for the phone version I used 42 for AV1 and 27 for H.264. My 12 second film was 2.2 MB as AV1, 2.5 as HEVC and 5.3 as H.264 at 2560 by 1440. If you see blocks in the HEVC file during a slow camera move, use two passes with a fixed bitrate, about 1600k at this size.

Some builds of ffmpeg print the color settings but don't write them to the file. In that case add `-vf setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709`.

In the page, the video should be muted, only play while it's visible, and have a pause button. Show the poster to people who have asked for reduced motion.

## Checking it

```sh
python3 scripts/check_film.py film.mp4 film.av1.mp4 --cuts 1.2 3.4 --sheet cuts.png
```

This looks at the color tags, the keyframes and the loop, and makes an image with six frames around each cut you name. Look at that image, and then also watch the film a few times at normal speed, because you can't judge the easing from stills.

## Problems I ran into

`page.waitForFunction` in Playwright never returned, although the film had loaded. GSAP timelines have a `then` method, so the browser treats them as a promise and waits for the film to finish. Return `Boolean(window.__timelines?.main)` instead.

HyperFrames may replace a system font with a different one. Load the font with `@font-face` from a file in the project.

If a cut comes one frame early, round the frame number up. If ffmpeg refuses to join clips and mentions "SAR", add `setsar=1` after each crop.

And when you change the film, remember everything that was made from it: the posters, the phone version and the version with sound. I had old footage left in four files that way.
