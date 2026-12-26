"""Render post images and the tutorial video with headless Chrome. macOS, needs opencv-python, numpy, pillow.
  python3 _trend/render.py images 2026-12-26          -> blog/img/<element id>.webp, from _trend/images/<date>.html
  python3 _trend/render.py stills 2026-12-26 OUTDIR   -> one video frame per spoken line
  python3 _trend/render.py times  2026-12-26 OUTDIR   -> speaks the lines, prints when each should start, then the total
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
        lines = p.js('SAY')
    subprocess.run([VOICE, ROOT + '/_trend/speak.py', out], input=json.dumps(lines).encode(), check=True)
    at, starts = .6, []
    for k in range(len(lines)):
        starts.append(round(at, 1))
        with wave.open(f'{out}/say-{k}.wav') as w:
            at += w.getnframes() / w.getframerate() + .7
    print(starts, int(at + 2))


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


def narrate(path, lines, seconds, out):
    """Mix the spoken lines, [[start, text], ...], over the music in path."""
    import numpy as np
    sr = 44100
    subprocess.run([VOICE, ROOT + '/_trend/speak.py', out], input=json.dumps(lines).encode(), check=True)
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
    mix[:len(bed)] += bed[:len(mix)] * .2
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((mix * 32767).astype('<i2').tobytes())


def video(date, out):
    import cv2
    import numpy as np
    silent, wav, final = f'{out}/silent.mp4', f'{out}/music.wav', f'{out}/{date}.mp4'
    with Page() as p:
        p.open(f'_trend/videos/{date}.html', 1920, 1080)
        total, lines = p.js('[DURATION, SAY]')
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
    music(wav, total)
    narrate(wav, lines, total, out)
    subprocess.run(['swift', ROOT + '/_trend/mux.swift', silent, wav, final], check=True)
    print(final)


{'images': images, 'stills': stills, 'times': times, 'video': video}[sys.argv[1]](*sys.argv[2:])
