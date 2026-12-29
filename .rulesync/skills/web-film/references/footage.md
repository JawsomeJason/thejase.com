# Footage

## Licenses

Decide first whether the page can show a credit, because that decides which licenses you can use. CC BY needs a credit, and CC0 doesn't.

[Mixkit](https://mixkit.co) was the best source for me. It has several clips from the same shoot, up to 4K, and you can search it with a script. Be careful, because some of its clips have a different license called Restricted, and those are mixed in with the free ones. For the free ones [the license](https://mixkit.co/license/#videoFree) says:

> Attribution is not required, however, we would appreciate it if you credit Mixkit where reasonably possible.

[The terms](https://mixkit.co/terms/) don't allow you to "aggregate or collate an Item(s) and make available on a stock or inventory basis", so I publish the edited film and not the original clip. You'll find the largest version at `https://assets.mixkit.co/videos/<id>/<id>-2160.mp4`.

For photos I used [WordPress Photos](https://wordpress.org/photos/). It can be searched at `https://wordpress.org/photos/wp-json/wp/v2/photos?search=soup`. [Its license page](https://wordpress.org/photos/license/) says "All photos are CC0 licensed", but also "Always verify that the work is actually under the CC0 license by doing a quick online search", because volunteers check the uploads and can miss something.

I had less luck elsewhere. Pexels, Pixabay, Unsplash and StockSnap ask scripts to prove they're human, and I didn't try to get around that. Coverr has a search at `coverr.co/api/videos?query=`, but out of 26 searches I got one clip that was any good (leave out results marked `is_premium` or `is_ai_generated`). Openverse blocks you for a day after ten or twenty searches if you don't have a key. Most of what's on Wikimedia Commons needs a credit.

Save a copy of the license page together with the clip's address and the date.

Before you use a clip, look at it at full size from beginning to end and check for brand names. You can't see that kind of thing in thumbnails. If you change the crop later, check again.

## Blender

Rendering something yourself is worth the effort if parts of the page have to line up with the footage, since Blender can export the exact position of every object for each frame. Draw the frame and the labels on a canvas in the same step and they'll match to about half a pixel. When I positioned labels over a playing `<video>` they were off by as much as 38 pixels.

```sh
blender -b --factory-startup -P scene.py -- wide out/wide 1 60 120
```

Let the script accept frame numbers, so that you can look at a few frames without rendering all of them. Calculate the movement in Python and set a keyframe on every frame. With the physics simulation it's hard to make something land where you need it. To get the right brand colors, convert the hex values to linear and set `view_transform` to `'Standard'`.

On macOS Blender sometimes hung right after it started and printed nothing. It was Python trying to write its cache inside the application. Setting `PYTHONDONTWRITEBYTECODE=1`, pointing `PYTHONPYCACHEPREFIX` at a folder of your own and starting Blender with `--python-use-system-env` fixed it. You can check this with `blender -b --python-expr "print('hi')"`.

Only run one render at a time. I had three going at once and each frame took over a minute instead of five seconds.

If everything is off by the same few pixels, check the height of the image. Mine had been rounded up to a multiple of 16.

## Footage that follows the scroll position

Encode it as H.264 with `-g 8 -bf 0` so that it can be played backwards. Test it on a real phone, and measure how far the picture is behind the scroll position and not only the frame rate, because the page can scroll smoothly while the video lags. With a normal `<video>` element mine was about 95 ms behind. Decoding the frames with WebCodecs solved that.
