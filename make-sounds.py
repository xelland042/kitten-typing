#!/usr/bin/env python3
"""Writes plugin/sounds/*.wav from arithmetic, so no recording needs a licence."""
import math, pathlib, random, struct, wave

RATE = 44100
random.seed(4)


def tone(seconds, f):
    return [f(i / RATE) for i in range(int(seconds * RATE))]


def sine(hz, t):
    return math.sin(2 * math.pi * hz * t)


def noise():
    return random.uniform(-1, 1)


def bell(t):
    return sum(sine(1320 * m, t) * a * math.exp(-t * d) for m, a, d in ((1, 0.5, 7), (2.76, 0.25, 11), (5.4, 0.12, 18)))


SOUNDS = {
    "classic": tone(0.07, lambda t: noise() * 0.5 * math.exp(-t * 160) + sine(190, t) * 0.5 * math.exp(-t * 70)),
    "clicky": tone(0.06, lambda t: (noise() * 0.6 + sine(3100, t) * 0.3) * (math.exp(-t * 420) + (0.7 * math.exp(-(t - 0.022) * 420) if t > 0.022 else 0))),
    "wood": tone(0.12, lambda t: (sine(820, t) * 0.6 + sine(1370, t) * 0.25) * math.exp(-t * 60)),
    "bubble": tone(0.11, lambda t: math.sin(2 * math.pi * (380 * t + 2600 * t * t)) * 0.6 * math.exp(-t * 26)),
    "paw": tone(0.1, lambda t: sine(105 - 260 * t, t) * 0.8 * math.exp(-t * 48)),
    "xylo": tone(0.35, lambda t: (sine(1047, t) * 0.5 + sine(4188, t) * 0.12) * math.exp(-t * 13)),
    "bell": tone(0.6, bell),
    "boing": tone(0.5, lambda t: math.sin(2 * math.pi * (240 * t + 9 * math.sin(2 * math.pi * 9 * t) * math.exp(-t * 5))) * 0.5 * math.exp(-t * 7)),
    "purr": tone(1.2, lambda t: (sine(52, t) + 0.6 * sine(104, t) + 0.3 * noise()) * 0.35 * (0.55 + 0.45 * sine(24, t)) * math.sin(math.pi * t / 1.2)),
}

out = pathlib.Path(__file__).parent / "plugin" / "sounds"
out.mkdir(exist_ok=True)
for name, samples in SOUNDS.items():
    with wave.open(str(out / f"{name}.wav"), "wb") as f:
        f.setnchannels(1), f.setsampwidth(2), f.setframerate(RATE)
        f.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32000)) for s in samples))
