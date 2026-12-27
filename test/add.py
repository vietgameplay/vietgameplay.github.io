#!/usr/bin/env python3
"""Adds an .ipa or .apk to https://vietgameplay.com/test/ : python3 test/add.py file.ipa [name]
Without a file it only writes index.html again (after a file was deleted). Then commit and push the test folder."""
import html, os, plistlib, re, shutil, sys, time, zipfile
from urllib.parse import quote

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = 'https://vietgameplay.com/test'
LIMIT = 100 * 1024 * 1024   # GitHub refuses larger files


def ipa_info(path):
    with zipfile.ZipFile(path) as z:
        app = next(re.match(r'Payload/[^/]+\.app/', n).group() for n in z.namelist() if re.match(r'Payload/[^/]+\.app/', n))
        info = plistlib.loads(z.read(app + 'Info.plist'))
        raw = z.read(app + 'embedded.mobileprovision') if app + 'embedded.mobileprovision' in z.namelist() else b''
    m = re.search(rb'<\?xml.*?</plist>', raw, re.S)
    prof = plistlib.loads(m.group()) if m else {}
    if not prof.get('ProvisionedDevices') and not prof.get('ProvisionsAllDevices'):
        sys.exit('This .ipa is signed for the App Store and cannot be installed from a link. Export it as Ad Hoc (Release Testing) or Development.')
    return info


def add(path, name):
    ext = os.path.splitext(path)[1].lower()
    if ext not in ('.ipa', '.apk'): sys.exit('Only .ipa and .apk files.')
    if os.path.getsize(path) >= LIMIT: sys.exit(f'{os.path.getsize(path) / 1048576:.0f} MB: GitHub refuses files over 100 MB.')
    name = re.sub(r'[^A-Za-z0-9._-]+', '-', name or os.path.splitext(os.path.basename(path))[0])
    folder = os.path.join(HERE, 'ios' if ext == '.ipa' else 'aos')
    if ext == '.ipa':
        i = ipa_info(path)
        with open(os.path.join(folder, name + '.plist'), 'wb') as f:
            plistlib.dump({'items': [{
                'assets': [{'kind': 'software-package', 'url': f'{SITE}/ios/{quote(name)}.ipa'}],
                'metadata': {'kind': 'software', 'bundle-identifier': i['CFBundleIdentifier'],
                             'bundle-version': i.get('CFBundleShortVersionString', '1.0'),
                             'title': i.get('CFBundleDisplayName') or i.get('CFBundleName') or name}}]}, f)
    dst = os.path.join(folder, name + ext)
    if os.path.abspath(path) != dst: shutil.copyfile(path, dst)


def rows(folder, ext):
    d, out = os.path.join(HERE, folder), []
    for f in sorted(x for x in os.listdir(d) if x.endswith(ext)):
        p, n = os.path.join(d, f), f[:-len(ext)]
        link = f'{folder}/{quote(f)}'
        if ext == '.ipa':
            if not os.path.exists(os.path.join(d, n + '.plist')): print('No .plist, left out (use add.py):', f); continue
            link = 'itms-services://?action=download-manifest&url=' + quote(f'{SITE}/ios/{quote(n)}.plist', safe='')
        out.append(f'<li><a href="{html.escape(link)}">{html.escape(n)}</a> <small>{os.path.getsize(p) / 1048576:.0f} MB · {time.strftime("%d/%m/%Y", time.localtime(os.path.getmtime(p)))}</small></li>')
    return '\n'.join(out) or '<li>Chưa có bản nào</li>'


def page():
    with open(os.path.join(HERE, 'index.html'), 'w') as f:
        f.write(f'''<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Bản thử</title>
<style>
body{{margin:0;font:17px/1.5 -apple-system,BlinkMacSystemFont,Roboto,Arial,sans-serif;color:#222}}
main{{max-width:560px;margin:0 auto;padding:24px 20px}}
ul{{list-style:none;padding:0}}li{{margin:10px 0}}
a{{display:block;padding:14px 16px;border-radius:12px;background:#0a66d8;color:#fff;text-decoration:none;font-weight:600}}
small{{color:#666}}
</style>
</head>
<body>
<main>
<h1>Bản thử</h1>
<h2>iPhone, iPad</h2>
<p>Mở trang này bằng Safari rồi bấm để cài. Máy phải có trong danh sách thiết bị của bản ký.</p>
<ul>
{rows('ios', '.ipa')}
</ul>
<h2>Android</h2>
<p>Bấm để tải, mở file và cho phép cài từ nguồn này.</p>
<ul>
{rows('aos', '.apk')}
</ul>
</main>
</body>
</html>
''')


if len(sys.argv) > 1: add(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
page()
print('Done: test/index.html')
