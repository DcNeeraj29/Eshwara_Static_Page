import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile

SR = 44100
rng = np.random.default_rng(42)
CHORD_LEN = 16.0          # seconds per chord
LOOP = 4 * CHORD_LEN      # 64 s loop
TAIL = 4.0                # render extra tail for seamless crossfade
N = int((LOOP + TAIL) * SR)
t = np.arange(N) / SR

chords = [
    [110.00, 130.81, 164.81, 196.00],   # Am7
    [87.31, 110.00, 130.81, 164.81],    # Fmaj7
    [130.81, 164.81, 196.00, 246.94],   # Cmaj7
    [98.00, 146.83, 196.00, 246.94],    # G
]

def env_for(index):
    """Raised-cosine envelope for one chord, overlapping 3 s into neighbours."""
    start = index * CHORD_LEN
    e = np.zeros(N)
    fade = 3.0
    a = start - fade
    b = start + CHORD_LEN + fade
    seg = (t >= a) & (t < b)
    x = (t[seg] - a) / (b - a)
    # smooth bump: rises over first fade, flat, falls over last fade
    up = np.clip((t[seg] - a) / (2 * fade), 0, 1)
    down = np.clip((b - t[seg]) / (2 * fade), 0, 1)
    e[seg] = (np.sin(up * np.pi / 2) ** 2) * (np.sin(down * np.pi / 2) ** 2)
    return e

pad_l = np.zeros(N)
pad_r = np.zeros(N)
for i, notes in enumerate(chords):
    e = env_for(i)
    for j, f in enumerate(notes):
        detune_l = 1 + 0.0012 * (j - 1.5)
        detune_r = 1 - 0.0012 * (j - 1.5)
        sl = np.zeros(N); sr = np.zeros(N)
        for k in range(1, 5):
            amp = 1.0 / (k ** 1.4)
            sl += amp * np.sin(2 * np.pi * f * detune_l * k * t)
            sr += amp * np.sin(2 * np.pi * f * detune_r * k * t)
        trem = 1 + 0.06 * np.sin(2 * np.pi * (0.11 + 0.02 * j) * t + j)
        pad_l += e * sl * trem * 0.10
        pad_r += e * sr * trem * 0.10

# Sparse bell plucks on chord tones, panned softly
bells_l = np.zeros(N); bells_r = np.zeros(N)
for i, notes in enumerate(chords):
    for step in range(10):
        onset = i * CHORD_LEN + 0.6 + step * 1.45 + rng.uniform(-0.15, 0.15)
        if onset >= LOOP:
            continue
        f = notes[rng.integers(len(notes))] * 2 * rng.choice([1, 2])
        s = int(onset * SR)
        L = int(3.2 * SR)
        if s + L >= N:
            continue
        tt = np.arange(L) / SR
        tone = np.exp(-tt * 1.6) * (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-tt * 3))
        pan = rng.uniform(0.3, 0.7)
        amp = 0.05
        bells_l[s:s + L] += tone * amp * (1 - pan)
        bells_r[s:s + L] += tone * amp * pan

left = pad_l + bells_l
right = pad_r + bells_r

# Warm low-pass for a soft, dark sound
sos = butter(2, 2600, btype='low', fs=SR, output='sos')
left = sosfilt(sos, left)
right = sosfilt(sos, right)

# Simple synthetic room reverb (decaying noise impulse)
ir_len = int(2.2 * SR)
ir_t = np.arange(ir_len) / SR
ir = rng.standard_normal(ir_len) * np.exp(-ir_t * 2.6)
ir *= 0.5 / np.sqrt(np.sum(ir ** 2))
wet_l = fftconvolve(left, ir)[:N]
wet_r = fftconvolve(right, ir)[:N]
left = 0.78 * left + 0.22 * wet_l
right = 0.78 * right + 0.22 * wet_r

# Seamless loop: fold the tail back onto the start, then cut to LOOP length
n_loop = int(LOOP * SR)
out_l = left[:n_loop].copy()
out_r = right[:n_loop].copy()
tail_l = left[n_loop:n_loop + int(TAIL * SR)]
tail_r = right[n_loop:n_loop + int(TAIL * SR)]
m = len(tail_l)
fade = np.linspace(0, 1, m)
out_l[:m] = out_l[:m] * fade + tail_l * (1 - fade)
out_r[:m] = out_r[:m] * fade + tail_r * (1 - fade)

# Fade the very first and last few ms to avoid clicks, normalize to -16 dBFS
edge = int(0.05 * SR)
ramp = np.linspace(0, 1, edge)
for arr in ():
    arr[:edge] *= ramp
    arr[-edge:] *= ramp[::-1]
peak = max(np.max(np.abs(out_l)), np.max(np.abs(out_r)))
gain = (10 ** (-16 / 20)) / peak
stereo = np.stack([out_l * gain, out_r * gain], axis=1)
pcm = (np.clip(stereo, -1, 1) * 32767).astype(np.int16)
wavfile.write('ambient.wav', SR, pcm)
print('wrote ambient.wav', pcm.shape, 'seconds=', pcm.shape[0] / SR)
