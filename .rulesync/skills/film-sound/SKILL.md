---
name: film-sound
description: Makes a soundtrack that lands on what a short film shows, and puts it on a page without breaking the loop. Use when a silent web film needs sound, when hits come early or late, when a looping video with sound stutters in Safari, when a score has to fit a new cut, and when loudness or clipping needs a check. Reach for it even when the ask is only "add some sound". For the film itself, use web-film.
---

# Film sound

If the film loops on a web page, don't put the sound in the video file. Safari's engine has a problem with looping videos that have an audio track: at the end it goes quiet, repeats about a second of old sound and then starts over a second and a half late. You won't see this in Chrome. Keep the video silent and play the sound from its own file with Web Audio; there's a working player in [references/loop.md](references/loop.md).

## Finding out when things happen

If the film was made with code, get the times from the code. Convert each one to the first frame that shows it, `math.ceil(seconds * 60 - 1e-6)`, since that's what people will see. For real footage you have to step through stills and write the times down by hand. Check the clip's own frame rate as well: mine ran at 24 fps, so anything in it can only be placed to within a couple of frames of the 60 fps film.

Before you pick a tempo, check whether the cuts already have one. In my film every cut and click happened to fall on a tenth of a second, which works out as sixteenth notes at 150 bpm. The music has to follow the cuts from there, even if that gives you odd bars (mine are 13, 7 and 8 sixteenths long). Don't move the typing onto the grid.

## Where to get the sounds

I used recordings from [Freesound](https://freesound.org) with the search filter set to CC0. Open the page of each sound and check the license there too, and keep a list of the addresses. For instruments there's [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), an orchestra whose license is "CC0 1.0 Universal". A few of its samples are badly out of tune (I had one that was off by five semitones) so check the pitch before you use a note.

When you place a sound, line up its attack with the frame. Most recordings have some silence or a slow start before that, so putting the start of the file on the cut makes everything late. Keyboard recordings need extra care because letting go of a key can be louder than pressing the next one; cut each press off before the next one starts.

Let the mix wrap around, so that a note which rings past the end of the film continues at the beginning. For the same reason it's better to leave the first 0.2 seconds free of new notes. If there's a bass line, double it an octave or two higher, or it will be missing on phones.

Marimba was good for fast steps. I also tried plucked strings, which respond too slowly when notes are 70 ms apart, and a glockenspiel, which made it sound like a ringtone.

## Checking it

```sh
uv run --with numpy python scripts/check_hits.py film-sound.m4a hits.json
```

`hits.json` lists the moments that should have a sound, like `[{"at": 1.2, "what": "key"}]`. The script measures how far each one is from the nearest jump in the audio and fails if it's more than a frame. It also wants -18 LUFS (use `--loudness` if you need something else) and a true peak below -1 dB. Run it on the encoded file and not on the WAV. My WAV peaked at -2.2 dB and the AAC I made from it at -0.8.

The script prints how many random moments would pass the same timing test, because a busy soundtrack has something going on everywhere and will always seem to be in time. Mine was at about 16%.

If your limiter is taking off much more than 3 dB, look for a few short peaks in the mix and turn those down, or round them off with `tanh`, before you touch the overall level.

These are the settings I used for the web:

```sh
ffmpeg -i mix.wav -c:a aac -b:a 192k -movflags +faststart film-sound.m4a
ffmpeg -i mix.wav -c:a libopus -b:a 128k film-sound.opus
```

None of this tells you whether it sounds good. Somebody has to listen to it, ideally on a phone as well as on headphones. If you can, make two or three versions with different ideas and choose after you've heard them all. I did, and I didn't pick the one that I had expected. Keep the other versions and their sources in case you change your mind.

When the film is edited later, run the check again and think about the music too. If the scene now means something else, moving the notes to the new times isn't enough.
