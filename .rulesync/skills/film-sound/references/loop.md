# Playing the sound next to a silent video

The video is a normal `<video muted loop playsinline>`. The script loads the sound when somebody presses the button, and starts it from the beginning whenever the video does.

```js
const video = document.querySelector("video");
const button = document.querySelector("button");
let audio, buffer, playing, on = false, before = 0;

const stop = () => {
  if (!playing) return;
  playing.level.gain.setTargetAtTime(0, audio.currentTime, 0.005);
  playing.node.stop(audio.currentTime + 0.04);
  playing = undefined;
};

const start = () => {
  stop();
  const node = new AudioBufferSourceNode(audio, { buffer });
  const level = new GainNode(audio);
  node.connect(level).connect(audio.destination);
  const clock = audio.currentTime;
  const ahead = 0.05;
  node.start(clock + ahead, Math.min(video.currentTime + (audio.outputLatency || 0) + ahead, buffer.duration));
  playing = { node, level, from: clock - video.currentTime, frames: 0, sum: 0, allowed: 0.04 };
};

const follow = () => {
  const now = video.currentTime;
  if (on && buffer && audio.state === "running" && !video.paused) {
    if (now < before) {
      if (before > video.duration - 0.5) playing = undefined; // let the last notes ring over the loop
      else stop();
    }
    if (!playing) {
      if (now >= 0.1) start();
    } else {
      playing.sum += audio.currentTime - playing.from - now;
      if (++playing.frames === 15) {
        if (Math.abs(playing.sum / 15) > playing.allowed) start();
        else Object.assign(playing, { frames: 0, sum: 0, allowed: 0.12 });
      }
    }
  }
  before = now;
  video.requestVideoFrameCallback(follow);
};
video.requestVideoFrameCallback(follow);

const ready = () => (audio ??= new AudioContext());
window.requestIdleCallback ? requestIdleCallback(ready) : setTimeout(ready, 500);

button.addEventListener("click", async () => {
  on = !on;
  button.textContent = on ? "Turn sound off" : "Turn sound on";
  if (!on) return stop();
  await ready().resume();
  buffer ??= await audio.decodeAudioData(await (await fetch("film-sound.m4a")).arrayBuffer());
});
video.addEventListener("pause", stop);
document.addEventListener("visibilitychange", () => document.hidden && stop());
```

`currentTime` can't be trusted in the first moments after the loop, which is why it waits for 0.1 seconds (without that the sound came 190 ms late). The drift is averaged over 15 frames because the audio clock moves in steps in Chromium. An earlier version of mine compared single frames and kept restarting the sound. The `AudioContext` is created before anybody presses the button since creating it takes a while, about 140 ms in my case, and the page can't do anything else during that time.

Don't start with sound. Make the button easy to find, though; mine was small at first and somebody asked me why there was no soundtrack. It's also good to have captions that say which sounds are heard.

If you need a single file with picture and sound, for a download for example, you can add the sound without encoding the picture again:

```sh
ffmpeg -i film.mp4 -i film-sound.m4a -map 0:v -map 1:a -c copy -movflags +faststart film-with-sound.mp4
```

I tested the player in Playwright's Chromium, Firefox and WebKit, but not on an iPhone.
