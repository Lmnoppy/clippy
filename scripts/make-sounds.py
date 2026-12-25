"""Synthesises the starter sounds and writes src/lib/catalogue.json.

Every sound is generated from scratch by this file, so nothing here is
sampled from someone else's recording. Needs python3, numpy and ffmpeg.
Run with: npm run sounds:build
"""

import json
import subprocess
from pathlib import Path

import numpy as np

SR = 44100
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "sounds"
rng = np.random.default_rng(7)


def t(d):
    return np.arange(int(SR * d)) / SR


def osc(freq, d, kind="sine"):
    """Oscillator. freq is a number, or an array sweeping over the duration."""
    n = int(SR * d)
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,)) if np.ndim(freq) == 0 else freq[:n]
    p = np.cumsum(f) / SR
    if kind == "sine":
        return np.sin(2 * np.pi * p)
    if kind == "square":
        return np.sign(np.sin(2 * np.pi * p)) * 0.6
    if kind == "saw":
        return 2 * (p % 1) - 1
    return 2 * np.abs(2 * (p % 1) - 1) - 1


def sweep(a, b, d):
    return a * (b / a) ** (t(d) / d)


def decay(d, rate):
    return np.exp(-t(d) * rate)


def fade(x, a=0.005, r=0.02):
    x = x.copy()
    na, nr = max(1, int(SR * a)), max(1, int(SR * r))
    x[:na] *= np.linspace(0, 1, na)
    x[-nr:] *= np.linspace(1, 0, nr)
    return x


def band(x, lo, hi):
    f = np.fft.rfft(x)
    w = np.fft.rfftfreq(len(x), 1 / SR)
    gain = 1 / (1 + (lo / np.maximum(w, 1)) ** 4) / (1 + (w / hi) ** 4)
    return np.fft.irfft(f * gain, len(x))


def noise(d, lo=20, hi=18000):
    x = band(rng.standard_normal(int(SR * d)), lo, hi)
    return x / np.max(np.abs(x))


def seq(*parts):
    return np.concatenate(parts)


def gap(d):
    return np.zeros(int(SR * d))


def mix(length, *layers):
    out = np.zeros(int(SR * length))
    for at, x in layers:
        i = int(SR * at)
        x = x[: len(out) - i]
        out[i : i + len(x)] += x
    return out


def echo(x, delay, gain, times):
    n = int(SR * delay)
    out = np.zeros(len(x) + n * times)
    for k in range(times + 1):
        out[k * n : k * n + len(x)] += x * gain**k
    return out


def brass(freq, d):
    x = sum(osc(freq * m, d, "saw") for m in (1, 1.004, 0.996))
    return fade(band(x, 120, 2600), 0.03, 0.06)


def airhorn():
    def blast(d):
        x = sum(osc(f, d, "saw") for f in (466, 470, 587, 698))
        return fade(np.tanh(band(x, 300, 5000) * 1.2), 0.01, 0.05)

    return seq(blast(0.16), gap(0.05), blast(0.16), gap(0.05), blast(0.16), gap(0.05), blast(1.0))


def sad_trombone():
    notes = [brass(f, 0.38) for f in (293.7, 277.2, 261.6)]
    d = 1.3
    last = 246.9 * (1 + 0.03 * np.sin(2 * np.pi * 5.5 * t(d))) * np.linspace(1, 0.93, int(SR * d))
    return seq(*notes, brass(last, d))


def fanfare():
    def chord(root, d):
        return sum(brass(root * m, d) for m in (1, 1.26, 1.5))

    return seq(chord(392, 0.13), gap(0.03), chord(392, 0.13), gap(0.03), chord(392, 0.13), gap(0.03), chord(523.3, 1.1))


def drum(freq, d=0.3):
    return osc(sweep(freq * 1.8, freq, d), d) * decay(d, 12) + noise(d, 200, 4000) * decay(d, 40) * 0.4


def snare(d=0.25):
    return noise(d, 900, 9000) * decay(d, 18) + osc(190, d) * decay(d, 25) * 0.6


def cymbal(d=1.3):
    return noise(d, 5000, 17000) * decay(d, 3.5) * 0.8


def rimshot():
    return mix(1.8, (0, snare()), (0.16, drum(110)), (0.42, drum(80)), (0.42, cymbal()))


def drumroll():
    d = 2.2
    hits = [(i * 0.045, snare(0.12) * (0.3 + 0.7 * i / 48)) for i in range(48)]
    return mix(d + 1.4, *hits, (d, drum(75, 0.5) * 1.3), (d, cymbal(1.3)))


def coin():
    return seq(fade(osc(987.8, 0.08, "square")), osc(1318.5, 0.5, "square") * decay(0.5, 7))


def jump():
    return fade(osc(sweep(220, 900, 0.28), 0.28, "square") * decay(0.28, 4))


def power_up():
    return seq(*[fade(osc(f, 0.07, "square")) for f in (392, 494, 587, 784, 988, 1175, 1568)], osc(1568, 0.3, "square") * decay(0.3, 9))


def game_over():
    return seq(*[fade(osc(f, 0.2, "tri") * decay(0.2, 3)) for f in (523, 494, 466, 440)], fade(osc(sweep(392, 130, 0.9), 0.9, "tri")))


def laser():
    return osc(sweep(2600, 140, 0.35), 0.35, "saw") * decay(0.35, 6)


def laser_burst():
    one = osc(sweep(1900, 260, 0.13), 0.13, "square") * decay(0.13, 9)
    return seq(*[one, gap(0.03)] * 5)


def explosion():
    d = 2.4
    x = noise(d, 25, 900) * decay(d, 2.2) * 1.4 + noise(d, 400, 7000) * decay(d, 9)
    return np.tanh((x + osc(sweep(90, 28, d), d) * decay(d, 2.5)) * 1.8)


def teleport():
    d = 1.1
    return fade(osc(sweep(180, 2400, d) * (1 + 0.12 * np.sin(2 * np.pi * 22 * t(d))), d) * np.linspace(0.3, 1, int(SR * d)), 0.05, 0.15)


def ufo():
    d = 2.4
    return fade(osc(620 + 180 * np.sin(2 * np.pi * 3.2 * t(d)), d), 0.2, 0.4)


def robot():
    beeps = [fade(osc(f, 0.09, "square") * (1 + 0.6 * osc(55, 0.09))) for f in rng.choice([330, 440, 523, 660, 784, 990], 11)]
    return seq(*beeps)


def wrong():
    d = 0.7
    return fade(band(osc(116, d, "saw") + osc(123, d, "square"), 60, 3500))


def correct():
    a = osc(784, 0.9) + osc(1568, 0.9) * 0.3
    b = osc(1046.5, 0.9) + osc(2093, 0.9) * 0.3
    return mix(1.1, (0, a * decay(0.9, 7)), (0.14, b * decay(0.9, 5)))


def bell(f, d=1.8):
    return sum(osc(f * m, d) * decay(d, r) * g for m, r, g in ((1, 2, 1), (2.76, 3.5, 0.5), (5.4, 6, 0.25), (8.9, 9, 0.1)))


def doorbell():
    return mix(2.6, (0, bell(659)), (0.55, bell(523, 2.0)))


def ding():
    return bell(1244, 1.6)


def boxing_bell():
    return mix(2.2, (0, bell(880, 0.6)), (0.22, bell(880, 0.6)), (0.44, bell(880, 1.7)))


def pop():
    return fade(osc(sweep(320, 1300, 0.07), 0.07) * decay(0.07, 25), 0.002, 0.01)


def boing():
    d = 1.0
    return osc(170 * (1 + 0.55 * np.sin(2 * np.pi * 13 * t(d)) * decay(d, 3.5)), d, "tri") * decay(d, 3.5)


def slide_up():
    d = 0.9
    return fade(osc(sweep(420, 1700, d) * (1 + 0.012 * np.sin(2 * np.pi * 7 * t(d))), d) + noise(d, 1500, 6000) * 0.05, 0.04, 0.05)


def slide_down():
    d = 1.1
    return fade(osc(sweep(1700, 300, d) * (1 + 0.012 * np.sin(2 * np.pi * 7 * t(d))), d) + noise(d, 1500, 6000) * 0.05, 0.04, 0.05)


def whoosh():
    d = 0.7
    return noise(d, 300, 3500) * np.sin(np.pi * t(d) / d) ** 3


def dramatic():
    def hit(f, d):
        x = sum(osc(f * m, d, "saw") for m in (1, 1.189, 1.414, 2))
        return fade(band(x, 60, 1800) * decay(d, 1.4), 0.01, 0.2)

    return seq(hit(146.8, 0.4), hit(138.6, 0.4), hit(110, 2.0))


def heartbeat():
    thump = osc(sweep(95, 42, 0.2), 0.2) * decay(0.2, 14)
    return mix(3.2, *[(i * 0.8 + o, thump * g) for i in range(4) for o, g in ((0, 1), (0.24, 0.7))])


def crickets():
    chirp = fade(osc(4400, 0.028) * 0.7, 0.005, 0.008)
    trill = seq(*[chirp, gap(0.014)] * 4)
    return seq(trill, gap(0.45), trill, gap(0.45), trill, gap(0.5), trill, gap(0.3))


def siren():
    d = 3.0
    return fade(band(osc(800 + 330 * np.sin(2 * np.pi * 0.67 * t(d) - np.pi / 2), d, "tri"), 200, 5000), 0.05, 0.3)


def alarm():
    b = fade(osc(960, 0.11, "square"))
    return seq(*([b, gap(0.05)] * 4 + [gap(0.3)]) * 2)


def record_scratch():
    d = 0.55
    f = 500 + 900 * np.abs(np.sin(2 * np.pi * 3.4 * t(d) ** 0.8))
    return fade(osc(f, d, "saw") * 0.5 + noise(d, 700, 6500) * np.abs(np.sin(2 * np.pi * 3.4 * t(d))))


def sonar():
    return echo(osc(1050, 0.5) * decay(0.5, 9), 0.55, 0.4, 3)


SOUNDS = [
    ("air-horn", "Air horn", airhorn, ["meme", "hype", "loud"]),
    ("sad-trombone", "Sad trombone", sad_trombone, ["fail", "meme", "music"]),
    ("fanfare", "Victory fanfare", fanfare, ["win", "music", "hype"]),
    ("rimshot", "Ba dum tss", rimshot, ["comedy", "drums", "meme"]),
    ("drum-roll", "Drum roll", drumroll, ["drums", "suspense"]),
    ("dramatic-sting", "Dun dun dun", dramatic, ["suspense", "meme", "music"]),
    ("record-scratch", "Record scratch", record_scratch, ["comedy", "meme"]),
    ("crickets", "Crickets", crickets, ["awkward", "comedy", "nature"]),
    ("coin", "Coin", coin, ["game", "win", "retro"]),
    ("jump", "Jump", jump, ["game", "retro"]),
    ("power-up", "Power up", power_up, ["game", "retro", "win"]),
    ("game-over", "Game over", game_over, ["game", "retro", "fail"]),
    ("laser", "Laser", laser, ["sci-fi", "game"]),
    ("laser-burst", "Laser burst", laser_burst, ["sci-fi", "game"]),
    ("explosion", "Explosion", explosion, ["loud", "game"]),
    ("teleport", "Teleport", teleport, ["sci-fi"]),
    ("ufo", "UFO", ufo, ["sci-fi", "suspense"]),
    ("robot-chatter", "Robot chatter", robot, ["sci-fi", "comedy"]),
    ("sonar", "Sonar ping", sonar, ["sci-fi", "suspense"]),
    ("wrong-buzzer", "Wrong answer", wrong, ["fail", "quiz", "loud"]),
    ("correct-chime", "Correct answer", correct, ["win", "quiz"]),
    ("ding", "Ding", ding, ["bell", "quiz"]),
    ("doorbell", "Doorbell", doorbell, ["bell", "home"]),
    ("boxing-bell", "Round one bell", boxing_bell, ["bell", "hype"]),
    ("pop", "Pop", pop, ["comedy", "short"]),
    ("boing", "Boing", boing, ["comedy", "cartoon"]),
    ("slide-up", "Slide whistle up", slide_up, ["comedy", "cartoon"]),
    ("slide-down", "Slide whistle down", slide_down, ["comedy", "cartoon", "fail"]),
    ("whoosh", "Whoosh", whoosh, ["transition", "short"]),
    ("heartbeat", "Heartbeat", heartbeat, ["suspense"]),
    ("siren", "Siren", siren, ["alert", "loud"]),
    ("alarm", "Alarm beeps", alarm, ["alert", "loud"]),
]


def peaks(x, bars=32):
    """Loudness per slice, 0 to 100, used to draw the waveform on each pad."""
    v = np.array([np.sqrt(np.mean(c**2)) for c in np.array_split(x, bars)])
    return [int(round(p)) for p in v / v.max() * 100]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    clips = []
    for slug, title, make, tags in SOUNDS:
        x = fade(make(), 0.002, 0.02)
        x = x / np.max(np.abs(x)) * 0.8
        path = OUT / f"{slug}.mp3"
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
             "-map_metadata", "-1", "-fflags", "+bitexact", "-b:a", "128k", str(path)],
            input=x.astype("<f4").tobytes(), check=True,
        )
        clips.append({"slug": slug, "title": title, "tags": tags, "seconds": round(len(x) / SR, 2), "bytes": path.stat().st_size, "peaks": peaks(x)})
    (ROOT / "src" / "lib" / "catalogue.json").write_text("[\n" + ",\n".join("  " + json.dumps(c) for c in clips) + "\n]\n")
    print(f"{len(clips)} clips, longest {max(c['seconds'] for c in clips)}s, total {sum(c['bytes'] for c in clips) // 1024} KB")


if __name__ == "__main__":
    main()
