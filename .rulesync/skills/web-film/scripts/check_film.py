"""Looks at a finished web film: numbers, loop, and six frames round each cut.

  python3 check_film.py film.mp4 [more films] [--cuts 1.2 3.4 --sheet cuts.png]
  python3 check_film.py --self-test

Needs ffmpeg and ffprobe. Exits 1 when a film is not fit for a page.
"""
import argparse, json, re, subprocess, sys, tempfile
from pathlib import Path


def run(*command):
    return subprocess.run(command, capture_output=True, text=True, check=True)


def facts(film):
    seen = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", film).stdout)
    picture = next(s for s in seen["streams"] if s["codec_type"] == "video")
    over, under = map(int, picture["avg_frame_rate"].split("/"))
    packets = run("ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "packet=pts_time,flags", "-of", "csv=p=0", film).stdout.split()
    keys = [float(p.split(",")[0]) for p in packets if ",K" in p]
    seconds = float(seen["format"]["duration"])
    top = Path(film).read_bytes()
    return {
        "codec": picture["codec_name"],
        "tag": picture["codec_tag_string"],
        "size": f'{picture["width"]}x{picture["height"]}',
        "fps": round(over / under, 2),
        "seconds": seconds,
        "megabytes": round(int(seen["format"]["size"]) / 1e6, 2),
        "pixels": picture["pix_fmt"],
        "color": picture.get("color_transfer", "none"),
        "sound": any(s["codec_type"] == "audio" for s in seen["streams"]),
        "keyframe_gap": round(max(b - a for a, b in zip(keys, keys[1:] + [seconds])), 2),
        "starts_fast": top.find(b"moov") < top.find(b"mdat"),
        "loop": loop(film, seconds, under / over),
    }


def loop(film, seconds, frame):
    with tempfile.TemporaryDirectory() as folder:
        run("ffmpeg", "-v", "error", "-i", film, "-frames:v", "2", f"{folder}/start%d.png")
        run("ffmpeg", "-v", "error", "-ss", f"{seconds - 2.5 * frame:.4f}", "-i", film, "-frames:v", "2", f"{folder}/end%d.png")

        def alike(one, other):
            said = run("ffmpeg", "-hide_banner", "-i", f"{folder}/{one}.png", "-i", f"{folder}/{other}.png", "-lavfi", "ssim", "-f", "null", "-").stderr
            return float(re.search(r"All:([\d.]+)", said)[1])

        return {"last_to_first": alike("end2", "start1"), "neighbors": min(alike("end1", "end2"), alike("start1", "start2"))}


def faults(seen):
    return [
        why
        for bad, why in [
            (not seen["starts_fast"], "the index stands at the end: -movflags +faststart"),
            (seen["pixels"] != "yuv420p" and seen["codec"] != "av1", "not yuv420p, which Safari may not play"),
            (seen["color"] != "bt709", "no bt709 tags, so the colors shift between browsers"),
            (seen["codec"] == "hevc" and seen["tag"] != "hvc1", "Safari wants -tag:v hvc1"),
            (seen["keyframe_gap"] > 0.55, "keyframes too far apart to jump around in the film"),
            (seen["loop"]["last_to_first"] < seen["loop"]["neighbors"] - 0.03, "the loop jumps: last and first frame differ more than neighbors do"),
        ]
        if bad
    ]


def sheet(film, cuts, out):
    with tempfile.TemporaryDirectory() as folder:
        for row, at in enumerate(cuts):
            run("ffmpeg", "-v", "error", "-ss", f"{max(at - 0.15, 0):.3f}", "-i", film, "-vf", "fps=20,scale=420:-1,tile=6x1:padding=4:color=white", "-frames:v", "1", f"{folder}/{row:02}.png")
        run("ffmpeg", "-v", "error", "-y", "-i", f"{folder}/%02d.png", "-vf", f"tile=1x{len(cuts)}:padding=8:color=white", "-frames:v", "1", out)


def check(films):
    bad = False
    for film in films:
        seen = facts(film)
        print(Path(film).name, *(f"{name}={value}" for name, value in seen.items()))
        for why in faults(seen):
            bad = True
            print("  FAIL", why)
    return bad


def self_test():
    with tempfile.TemporaryDirectory() as folder:
        tags = ["-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart"]
        still, moving = f"{folder}/still.mp4", f"{folder}/moving.mp4"
        run("ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=red:s=320x180:r=60:d=2", "-vf", "setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709", "-c:v", "libx264", "-g", "30", *tags, still)
        run("ffmpeg", "-v", "error", "-f", "lavfi", "-i", "testsrc=s=320x180:r=60:d=2", "-c:v", "libx264", "-g", "120", "-pix_fmt", "yuv420p", moving)
        assert not check([still])
        assert check([moving])
        sheet(moving, [0.05, 1], f"{folder}/cuts.png")
        assert Path(f"{folder}/cuts.png").stat().st_size
    print("self-test passed")


if __name__ == "__main__":
    ask = argparse.ArgumentParser()
    ask.add_argument("films", nargs="*")
    ask.add_argument("--cuts", nargs="*", type=float)
    ask.add_argument("--sheet", default="cuts.png")
    ask.add_argument("--self-test", action="store_true")
    said = ask.parse_args()
    if said.self_test:
        self_test()
    else:
        if said.cuts:
            sheet(said.films[0], said.cuts, said.sheet)
        sys.exit(check(said.films))
