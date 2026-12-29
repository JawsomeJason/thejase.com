"""Does each sound land on its picture? Measures the encoded file, not the mix.

  uv run --with numpy python check_hits.py film.mp4 hits.json [--fps 60] [--loudness -18]
  uv run --with numpy python check_hits.py --self-test

hits.json: [{"at": 1.2, "what": "key"}, ...], in seconds. Exits 1 when something fails.
"""
import argparse, json, re, subprocess, sys, tempfile
import numpy as np

RATE = 48000
SAMPLES_PER_MS = RATE // 1000
SEARCH_MS = 50
MS_BEFORE_HIT = 12
LEAST_JUMP_DB = 5
MOST_TRUE_PEAK_DB = -1.0
BASS_ENDS_HZ = 200
SAME_JUMP_DB = 0.5


def decode(path):
    said = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vn", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-"], capture_output=True, check=True)
    return np.frombuffer(said.stdout, np.float32).reshape(-1, 2).astype(float)


def loudness(path):
    said = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True, check=True).stderr
    end = said[said.rindex("Summary:"):]
    return float(re.search(r"I:\s+(-?[\d.]+|-inf)", end)[1]), float(re.search(r"Peak:\s+(-?[\d.]+|-inf)", end)[1])


def without_bass(sound):
    spectrum = np.fft.rfft(sound, axis=0)
    spectrum[np.fft.rfftfreq(len(sound), 1 / RATE) < BASS_ENDS_HZ] = 0
    return np.fft.irfft(spectrum, len(sound), axis=0)


def jump_at_each_ms(sound):
    loud = np.abs(sound).max(1)
    ms = loud[: len(loud) // SAMPLES_PER_MS * SAMPLES_PER_MS].reshape(-1, SAMPLES_PER_MS).max(1)
    before = np.sqrt(np.mean([np.roll(ms, k) ** 2 for k in range(1, MS_BEFORE_HIT + 1)], 0))
    after = np.max([np.roll(ms, -k) for k in range(5)], 0)
    return 20 * np.log10((after + 1e-5) / (before + 1e-5))


def sharpest_near(rise, at):
    middle = round(at * 1000)
    span = np.arange(middle - SEARCH_MS, middle + SEARCH_MS + 1)
    around = rise[span % len(rise)]
    start_of_hit = np.flatnonzero(around >= around.max() - SAME_JUMP_DB)[-1]
    return int(span[start_of_hit] - middle), float(around[start_of_hit])


def grade(path, hits, fps, target):
    sound, (level, peak) = decode(path), loudness(path)
    rise, frame, failed = jump_at_each_ms(without_bass(sound)), 1000 / fps, []

    def lands(at):
        off, jump = sharpest_near(rise, at)
        return abs(off) <= frame and jump >= LEAST_JUMP_DB

    for hit in hits:
        off, jump = sharpest_near(rise, hit["at"])
        good = lands(hit["at"])
        print(f'{"ok  " if good else "FAIL"} {hit["at"]:7.3f} s  {off:+4d} ms ({off / frame:+.1f} frames)  {jump:5.1f} dB  {hit.get("what", "")}')
        if not good:
            failed.append(hit["at"])
    chance = np.mean([lands(at) for at in np.random.default_rng(1).uniform(0, len(rise) / 1000, 300)])
    print(f"\n{len(hits) - len(failed)} of {len(hits)} land within a frame. A random moment would pass {chance:.0%} of the time.")
    print(f"{level} LUFS, true peak {peak} dB, {len(sound) / RATE:.3f} s")
    if chance > 0.3:
        failed.append("so busy that the timing proves nothing")
    if abs(level - target) > 1:
        failed.append(f"loudness is not {target}")
    if peak > MOST_TRUE_PEAK_DB:
        failed.append("true peak")
    print("PASS" if not failed else f"FAIL: {failed}")
    return failed


def self_test():
    cues = [0.5, 1.25, 2.0, 2.8]
    click = np.exp(-np.arange(4000) / 700) * np.sin(np.arange(4000) * 0.3)
    with tempfile.TemporaryDirectory() as folder:
        for late in (0, 40):
            sound = np.random.default_rng(2).normal(0, 0.001, RATE * 4)
            for at in cues:
                start = round((at + late / 1000) * RATE)
                sound[start : start + 4000] += click * 0.6
            path = f"{folder}/{late}.wav"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f64le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-ac", "2", path], input=sound.tobytes(), check=True)
            failed = grade(path, [{"at": at} for at in cues], 60, loudness(path)[0])
            assert bool(failed) == bool(late), (late, failed)
    print("self-test passed")


if __name__ == "__main__":
    if "--self-test" in sys.argv:
        self_test()
    else:
        ask = argparse.ArgumentParser()
        ask.add_argument("sound")
        ask.add_argument("hits")
        ask.add_argument("--fps", type=float, default=60)
        ask.add_argument("--loudness", type=float, default=-18)
        said = ask.parse_args()
        sys.exit(bool(grade(said.sound, json.load(open(said.hits)), said.fps, said.loudness)))
