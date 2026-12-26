// Last scene of every video: a short look at one of our apps. Load /apps.js first.
// const app = outro('candle', 170, 'Candle – Happy Birthday', 'the App Store'); then call app(t) at the end of seek(t).
// The right side shows the features from apps.js. Pass screenshot numbers only when everything in them is ours: no photos, no other game.
function outro(slug, start, name, store, shots = []) {
  const a = APPS.find(x => x.slug === slug), el = document.createElement('div');
  el.style.cssText = `left:0;top:0;width:1920px;height:1080px;background:${a.bg};color:${a.fg}`;
  const shot = (n, x) => `<img src="/apps/${slug}/${n}.webp" style="position:absolute;left:${x}px;top:${540 - 198 * a.size[1] / a.size[0]}px;width:396px;border-radius:44px">`;
  el.innerHTML = `<div style="position:absolute;left:110px;top:200px;width:760px;font:600 44px/1.35 'Be Vietnam Pro'">
<img src="/apps/${slug}/icon.webp" style="display:block;width:170px;border-radius:38px;margin-bottom:34px"><span style="font-size:34px">Our app</span>
<b style="display:block;margin:8px 0 26px;font-size:92px;line-height:1.05;font-weight:600;letter-spacing:-.04em">${name}</b>${a.tagline}<br>Search for it on ${store}.</div>${shots.map((n, i) => shot(n, 960 + i * 454)).join('') || a.features.map((f, i) => `<div style="position:absolute;left:960px;top:${540 - a.features.length * 95 + i * 190}px;width:850px;height:160px;box-sizing:border-box;padding:0 48px;border-radius:36px;background:#ffffff26;display:flex;align-items:center;font:600 42px/1.25 'Be Vietnam Pro'">${f}</div>`).join('')}`;
  document.body.append(el);
  const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 4);
  const play = t => {
    el.style.display = t < start ? 'none' : 'block';
    el.style.transform = `translateY(${1080 * (1 - ease((t - start) / .7))}px)`;
    [...el.children].forEach((c, i) => c.style.transform = `translateY(${120 * (1 - ease((t - start - .25 - i * .2) / .7))}px)`);
  };
  play.el = el;
  return play;
}
