"""Speak lines with Kokoro (Apache 2.0): speak.py OUTDIR [SPEED] < lines.json -> OUTDIR/say-<n>.wav
Runs in its own Python, see VOICE in render.py. Voice am_onyx: American, male, deep."""
import json, os, sys, wave
import numpy as np
from kokoro_onnx import Kokoro

home = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(sys.executable))))
kokoro = Kokoro(home + '/kokoro-v1.0.int8.onnx', home + '/voices-v1.0.bin')
for k, (_, text) in enumerate(json.load(sys.stdin)):
    s, sr = kokoro.create(text, voice='am_onyx', speed=float((sys.argv + [1])[2]), lang='en-us')
    with wave.open(f'{sys.argv[1]}/say-{k}.wav', 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((np.clip(s, -1, 1) * 32767).astype('<i2').tobytes())
