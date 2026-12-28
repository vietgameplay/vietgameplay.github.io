// Fast video: full-screen 3D scenes from stage.js, huge words, a cut every 2 to 4 seconds, sound on the hits.
// show({ scenes, look, music, lines, times }) where lines = [{ say, cuts: [[part of the line 0..1, scene, options, words, sound], ...] }]
// words = [[html, css, seconds after the cut], ...]   options may be a function of the seconds since the cut.
// times comes from  render.py times <name>  (videos/<name>.times.js): the length of every spoken line.
document.head.insertAdjacentHTML('beforeend', `<style>
@font-face{font-family:Mont;src:url(/_trend/Montserrat.ttf);font-weight:100 900}
body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#000;position:relative;font-family:Mont}
#cam,#cam canvas,#hit{position:absolute;inset:0;width:1920px;height:1080px}
.w{position:absolute;font-weight:900;font-size:170px;line-height:.98;letter-spacing:-.035em;color:#fff;text-transform:uppercase;-webkit-text-stroke:26px #0b0b16;paint-order:stroke fill;filter:drop-shadow(0 12px 0 #0006);white-space:nowrap}
.w b{font-weight:900;color:var(--pop)} .w.p{-webkit-text-stroke:0;background:var(--pop);color:#0b0b16;padding:.1em .28em .12em;border-radius:.2em} .w.r{-webkit-text-stroke:0;background:#ff2b3d;color:#fff;padding:.1em .28em .12em;border-radius:.2em}
.w.p,.w.r{width:max-content;margin:auto} .w.n{text-transform:none} .w img{display:block}
</style>`);
const clamp = x => Math.max(0, Math.min(1, x)), ease = x => 1 - Math.pow(1 - clamp(x), 4), mix = (a, b, k) => a + (b - a) * k;
const spring = x => x <= 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(13 * x);
function show({ scenes, look, music, lines, times, tail = 1.6 }) {
  const st = stage(1920, 1080, scenes), cam = document.createElement('div'), hit = document.createElement('div');
  cam.id = 'cam'; hit.id = 'hit'; cam.append(st); document.body.append(cam, hit); document.body.style.setProperty('--pop', look.pop || '#ffe600');
  let at = .15; const SAY = [], cuts = [], SFX = [];
  lines.forEach((l, i) => {
    const len = (times || [])[i] || 4; at += l.before || 0; SAY.push([+at.toFixed(3), l.say]);
    l.cuts.forEach(c => { const t = c[0] === 0 ? at - (i ? .12 : .15) - (l.before || 0) : at + c[0] * len; cuts.push({ t, scene: c[1], opt: c[2] || {}, words: c[3] || [] }); (c[4] || 'whoosh').split(' ').filter(s => s !== 'none').forEach(s => SFX.push([+Math.max(0, t).toFixed(3), s])); });
    at += len + (l.gap ?? .36);
  });
  window.DURATION = at + tail; window.SAY = SAY; window.SFX = SFX; window.MUSIC = music; window.CUTS = cuts;
  cuts.forEach(c => { c.el = document.createElement('div'); c.el.innerHTML = c.words.map(w => `<div class="w ${w[3]||""}" style="${w[1]}">${w[0]}</div>`).join(''); document.body.insertBefore(c.el, hit); });
  window.seek = t => {
    const i = Math.max(0, cuts.findLastIndex(c => t >= c.t)), c = cuts[i], q = t - c.t, o = typeof c.opt === 'function' ? c.opt(q) : c.opt;
    st.draw(c.scene, t, { sky: look.sky, acc: look.acc, aa: 2, ...o });
    const shake = (o.shake || 0) * Math.exp(-5 * q), z = 1.02 + (o.push ?? .012) * q + .1 * Math.exp(-9 * q);
    cam.style.transform = `translate(${shake*Math.sin(t*71)}px,${shake*Math.cos(t*59)}px) scale(${z})`;
    hit.style.background = `rgba(255,255,255,${(o.flash||0)*Math.exp(-9*q)})`;
    cuts.forEach((k, j) => { k.el.style.display = j === i ? 'block' : 'none'; });
    [...c.el.children].forEach((e, j) => { const k = q - (c.words[j][2] || 0), s = spring(k); e.style.opacity = k > 0 ? 1 : 0;
      const live = c.words[j][4]; if (live) e.innerHTML = live(k);
      e.style.scale = 1.5 - .5 * s; e.style.rotate = (4 * (1 - s) - (j % 2 ? -1.5 : 1.5)) + 'deg'; });
  };
  seek(0);
}
