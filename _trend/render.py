"""Render post images and the tutorial video with headless Chrome. macOS, needs opencv-python, numpy, pillow.
  python3 _trend/render.py images 2026-12-26          -> blog/img/<element id>.webp, from _trend/images/<date>.html
  python3 _trend/render.py stills 2026-12-26 OUTDIR   -> one video frame per spoken line
  python3 _trend/render.py times  2026-12-26 OUTDIR   -> speaks the lines, prints when each should start, then the total
  python3 _trend/render.py cuts   2026-12-26 OUTDIR   -> one frame per cut (show.js videos)
  python3 _trend/render.py thumb  2026-12-26-x OUTDIR -> OUTDIR/<name>.jpg, the YouTube thumbnail, from _trend/thumbs/
  python3 _trend/render.py video  2026-12-26 OUTDIR   -> OUTDIR/<date>.mp4, from _trend/videos/<date>.html
"""
import base64, io, json, os, shutil, socket, struct, subprocess, sys, tempfile, time, urllib.request, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
FPS = 30
# Kokoro lives outside the repo: a venv with kokoro-onnx, the model and the voices
VOICE = os.path.expanduser('~/Library/Application Support/vietgameplay-voice/venv/bin/python')


class Page:
    def __enter__(self):
        self.tmp = tempfile.mkdtemp()
        quiet = dict(stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8792', '--bind', '127.0.0.1', '-d', ROOT], **quiet)
        self.chrome = subprocess.Popen([CHROME, '--headless=new', '--remote-debugging-port=9392', '--user-data-dir=' + self.tmp,
                                        '--hide-scrollbars', '--no-first-run', 'about:blank'], **quiet)
        for _ in range(80):
            try:
                tabs = json.load(urllib.request.urlopen('http://127.0.0.1:9392/json'))
                break
            except OSError:
                time.sleep(.25)
        path = [t for t in tabs if t['type'] == 'page'][0]['webSocketDebuggerUrl'].split('9392')[1]
        self.sock = socket.create_connection(('127.0.0.1', 9392))
        key = base64.b64encode(os.urandom(16)).decode()
        self.sock.sendall(f'GET {path} HTTP/1.1\r\nHost: 127.0.0.1:9392\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                          f'Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n'.encode())
        self.inp = self.sock.makefile('rb')
        while self.inp.readline() != b'\r\n':
            pass
        self.n = 0
        self.call('Page.enable')
        return self

    def __exit__(self, *_):
        self.chrome.terminate()
        self.srv.terminate()
        self.chrome.wait()
        shutil.rmtree(self.tmp, ignore_errors=True)

    def call(self, method, **params):
        self.n += 1
        data = json.dumps(dict(id=self.n, method=method, params=params)).encode()
        mask = os.urandom(4)
        head = b'\x81' + (bytes([128 | len(data)]) if len(data) < 126 else bytes([254]) + struct.pack('>H', len(data)))
        self.sock.sendall(head + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))
        while True:
            size = self.inp.read(2)[1] & 127
            if size > 125:
                size = struct.unpack('>H' if size == 126 else '>Q', self.inp.read(2 if size == 126 else 8))[0]
            msg = json.loads(self.inp.read(size))
            if msg.get('id') == self.n:
                if 'error' in msg or 'exceptionDetails' in msg.get('result', {}):
                    raise RuntimeError(msg)
                return msg['result']

    def js(self, code):
        return self.call('Runtime.evaluate', expression=code, returnByValue=True, awaitPromise=True)['result'].get('value')

    def open(self, path, w, h):
        self.call('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=False)
        self.call('Page.navigate', url='http://127.0.0.1:8792/' + path)
        time.sleep(1.5)
        self.js('document.fonts.ready.then(() => 1)')

    def shot(self, **kw):
        return base64.b64decode(self.call('Page.captureScreenshot', **kw)['data'])


def images(date):
    from PIL import Image
    out = ROOT + '/blog/img'
    os.makedirs(out, exist_ok=True)
    with Page() as p:
        p.open(f'_trend/images/{date}.html', 1200, 675 * 8)
        for i, y in p.js("[...document.querySelectorAll('.im')].map(e => [e.id, e.offsetTop])"):
            png = p.shot(format='png', clip=dict(x=0, y=y, width=1200, height=675, scale=1))
            Image.open(io.BytesIO(png)).convert('RGB').save(f'{out}/{i}.webp', quality=86, method=6)
            print(f'blog/img/{i}.webp')


def stills(date, out):
    with Page() as p:
        p.open(f'_trend/videos/{date}.html', 1920, 1080)
        for k, (at, _) in enumerate(p.js('SAY')):  # one per spoken line, 3 seconds in
            p.js(f'seek({at + 3})')
            open(f'{out}/still-{k}.jpg', 'wb').write(p.shot(format='jpeg', quality=70))


def times(date, out):
    with Page() as p:
        p.open(f'_trend/videos/{date}.html', 1920, 1080)
        lines, speed = p.js('SAY'), p.js('window.MUSIC && MUSIC.speed') or 1.0
    subprocess.run([VOICE, ROOT + '/_trend/speak.py', out, str(speed)], input=json.dumps(lines).encode(), check=True)
    at, starts, exact = .6, [], []
    for k in range(len(lines)):
        starts.append(round(at, 1))
        with wave.open(f'{out}/say-{k}.wav') as w:
            at += w.getnframes() / w.getframerate() + .7
        exact.append(at)
    print(starts, int(at + 2))
    lens = [round(b - a - .7, 3) for a, b in zip([.6] + exact, exact)]
    if speed != 1.0:  # show.js videos read the lengths from here
        open(f'{ROOT}/_trend/videos/{date}.times.js', 'w').write(f'const TIMES={lens};\n')


def music(path, seconds):
    """A small synthesised loop, so there is no licensing to worry about."""
    import numpy as np
    sr = 44100
    out = np.zeros(int(sr * (seconds + 3)))

    def note(at, midi, length, vol, bright):
        t = np.arange(int(sr * length)) / sr
        f = 440 * 2 ** ((midi - 69) / 12)
        s = np.sin(2 * np.pi * f * t) + bright * np.sin(4 * np.pi * f * t) * np.exp(-t * 6)
        s *= np.minimum(1, t * 90) * np.exp(-t * 3 / length) * vol
        i = int(at * sr)
        s = s[:max(0, len(out) - i)]
        out[i:i + len(s)] += s

    beat = 60 / 96
    chords = [(48, 55, 64, 67, 71), (45, 52, 60, 64, 67), (41, 53, 60, 64, 69), (43, 50, 59, 62, 67)]
    for b in range(int(seconds / beat)):
        c = chords[b // 4 % 4]
        if b % 4 == 0:
            for m in c:
                note(b * beat, m, 4 * beat, .07, .1)
        note(b * beat, c[0] - 12, beat, .16 if b % 2 == 0 else .07, .2)
        for h in range(2):
            note((b + h / 2) * beat, c[2 + (b * 2 + h) % 3] + 12, .7, .055, .5)
    out = out[:int(sr * seconds)]
    fade = np.linspace(1, 0, sr * 2)
    out[-len(fade):] *= fade
    pcm = (out / np.abs(out).max() * .6 * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


def score(path, seconds, style, sfx):
    """Faster music with drums, and a sound on every cut. style: bpm, root (midi), minor, drop (seconds of quiet build-up)."""
    import numpy as np
    sr, rng = 44100, np.random.default_rng(7)
    out = np.zeros(int(sr * (seconds + 4)))
    T = lambda s: np.arange(int(sr * s)) / sr

    def put(at, s, vol):
        i = int(at * sr)
        s = s[:max(0, len(out) - i)]
        out[i:i + len(s)] += s * vol

    def low(x, k):  # soften noise or a saw
        return np.convolve(x, np.ones(k) / k, 'same')

    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    t = T(.32); kick = np.sin(2 * np.pi * (48 * t + 9 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11)
    t = T(.2); clap = low(rng.standard_normal(len(t)), 4) * np.exp(-t * 24)
    t = T(.05); hat = np.diff(rng.standard_normal(len(t) + 1)) * np.exp(-t * 90)
    beat, root = 60 / style['bpm'], style['root']
    steps = [0, -4, 3, -2] if style.get('minor', True) else [0, 7, 9, 5]
    third = 3 if style.get('minor', True) else 4
    drop = style.get('drop', 0)
    for b in range(int(seconds / beat)):
        at, bar = b * beat, b // 4
        r = root + steps[bar % 4]
        on = at >= drop
        rest = bar % 16 == 15  # a breath every 16 bars
        if on and not rest:
            put(at, kick, .5)
            if b % 2:
                put(at, clap, .16)
            for h in (0, .5):
                put(at + h * beat, hat, .05 if h else .025)
        for h in range(4):
            if on and h != 0:
                t = T(beat / 4); s = np.sign(np.sin(2 * np.pi * hz(r - 12) * t)) * np.exp(-t * 6)
                put(at + h * beat / 4, low(s, 40), .12)
            t = T(.35); m = r + 12 + [0, third + (r - root in (-4, 3, -2) and third == 3), 7, 12][(b * 4 + h * 3) % 4]
            put(at + h * beat / 4, (np.sin(2 * np.pi * hz(m) * t) + .4 * np.sin(4 * np.pi * hz(m) * t)) * np.exp(-t * 11), .05 if on else .035)
        if b % 4 == 0:
            t = T(4 * beat)
            for m in (r, r + 7, r + 12):
                put(at, np.sin(2 * np.pi * hz(m) * t) * np.minimum(1, t * 4) * np.exp(-t * .5), .045)
    out = out / np.abs(out).max() * .5
    for at, kind in sfx:
        if kind == 'whoosh':
            t = T(.38); n = rng.standard_normal(len(t)); k = np.sin(np.pi * t / .38) ** 2
            put(max(0, at - .16), (low(n, 8) * (1 - t / .38) + low(n, 30) * 2 * t / .38) * k, .5)
        elif kind == 'boom':
            t = T(1.3); put(at, np.sin(2 * np.pi * (34 * t + 14 * (1 - np.exp(-t * 14)))) * np.exp(-t * 3.4) + low(rng.standard_normal(len(t)), 20) * np.exp(-t * 9), .6)
        elif kind == 'coin':
            for d, m in ((0, 83), (.08, 88)):
                t = T(.5); put(at + d, (np.sin(2 * np.pi * hz(m) * t) + .3 * np.sin(6 * np.pi * hz(m) * t)) * np.exp(-t * 9), .22)
        elif kind == 'click':
            t = T(.09); put(at, low(rng.standard_normal(len(t)), 3) * np.exp(-t * 70) + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 45), .9)
        elif kind == 'no':
            for d, m in ((0, 50), (.17, 46)):
                t = T(.24); put(at + d, low(np.sign(np.sin(2 * np.pi * hz(m) * t)), 16) * np.exp(-t * 5), .3)
        elif kind == 'rise':
            t = T(1.2); put(max(0, at - 1.2), low(rng.standard_normal(len(t)), 6) * (t / 1.2) ** 3 + .5 * np.sin(2 * np.pi * (180 * t + 260 * t * t)) * (t / 1.2) ** 2, .32)
        elif kind == 'tick':
            t = T(.04); put(at, np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 120), .3)
    out = np.tanh(out[:int(sr * seconds)] * 1.1)
    out[-sr * 2:] *= np.linspace(1, 0, sr * 2)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((out / max(1, np.abs(out).max()) * 32767).astype('<i2').tobytes())


def narrate(path, lines, seconds, out, bed_level=.2, speed=1.0):
    """Mix the spoken lines, [[start, text], ...], over the music in path."""
    import numpy as np
    sr = 44100
    subprocess.run([VOICE, ROOT + '/_trend/speak.py', out, str(speed)], input=json.dumps(lines).encode(), check=True)
    voice = np.zeros(int(sr * seconds))
    for k, (at, text) in enumerate(lines):
        with wave.open(f'{out}/say-{k}.wav') as w:
            rate = w.getframerate()
            s = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768
        s = np.interp(np.arange(0, len(s) - 1, rate / sr), np.arange(len(s)), s)
        end = lines[k + 1][0] if k + 1 < len(lines) else seconds
        if at + len(s) / sr > end:
            raise SystemExit(f'line {k} runs {at + len(s) / sr - end:.1f}s too long: {text}')
        voice[int(at * sr):int(at * sr) + len(s)] = s
    with wave.open(path) as w:
        bed = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768
    mix = voice / np.abs(voice).max() * .8
    if bed_level > .2:  # louder music: a denser voice, and let the music dip under it
        mix = np.tanh(mix * 2.2) * .8
        level = np.convolve(np.abs(mix), np.ones(8820) / 8820, 'same')
        bed = bed[:len(mix)] * (1 - .62 * np.clip(level[:len(bed)] / .05, 0, 1))
    mix[:len(bed)] += bed[:len(mix)] * bed_level
    mix /= max(1, np.abs(mix).max())
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((mix * 32767).astype('<i2').tobytes())


def sound(wav, total, lines, style, sfx, out):
    if style:
        score(wav, total, style, sfx)
        narrate(wav, lines, total, out, .5, style['speed'])
    else:
        music(wav, total)
        narrate(wav, lines, total, out)


def video(date, out):
    import cv2
    import numpy as np
    silent, wav, final = f'{out}/silent.mp4', f'{out}/music.wav', f'{out}/{date}.mp4'
    with Page() as p:
        p.open(f'_trend/videos/{date}.html', 1920, 1080)
        total, lines, style, sfx = p.js('[DURATION, SAY, window.MUSIC || null, window.SFX || []]')
        for old in (silent, final):  # neither writer overwrites
            if os.path.exists(old):
                os.remove(old)
        writer = cv2.VideoWriter(silent, cv2.CAP_AVFOUNDATION, cv2.VideoWriter_fourcc(*'avc1'), FPS, (1920, 1080))
        if not writer.isOpened():
            raise SystemExit('no H.264 writer')
        for i in range(int(total * FPS)):
            p.js(f'seek({i / FPS})')
            writer.write(cv2.imdecode(np.frombuffer(p.shot(format='jpeg', quality=95), 'u1'), 1))
        writer.release()
    sound(wav, total, lines, style, sfx, out)
    for quality in (.6, .5, .43, .37, .31, .25, .2):  # the best that fits: uploads stop at 10 MB
        if os.path.exists(final):
            os.remove(final)
        subprocess.run(['swift', ROOT + '/_trend/mux.swift', silent, wav, final, str(quality)], check=True, stderr=subprocess.DEVNULL)
        for f in os.listdir(out):  # AVFoundation leaves copies behind
            if '.sb-' in f:
                os.remove(f'{out}/{f}')
        print('quality', quality, os.path.getsize(final))
        if os.path.getsize(final) < 9.9e6:
            break
    else:
        raise SystemExit('still over 10 MB: make the video shorter or calmer')
    print(final)


def thumb(name, out):
    """OUTDIR/<name>.jpg, 1280 x 720 and under 2 MB, from _trend/thumbs/<name>.html"""
    with Page() as p:
        p.open(f'_trend/thumbs/{name}.html', 1280, 720)
        open(f'{out}/{name}.jpg', 'wb').write(p.shot(format='jpeg', quality=92))
    print(f'{out}/{name}.jpg')


def cuts(date, out):
    """One frame per cut, .9 seconds in, for show.js videos"""
    with Page() as p:
        p.open(f'_trend/videos/{date}.html', 1920, 1080)
        for k, at in enumerate(p.js('CUTS.map(c => c.t)')):
            p.js(f'seek({at + .9})')
            open(f'{out}/cut-{k:02}.jpg', 'wb').write(p.shot(format='jpeg', quality=70))


{'images': images, 'thumb': thumb, 'cuts': cuts, 'stills': stills, 'times': times, 'video': video}[sys.argv[1]](*sys.argv[2:])
