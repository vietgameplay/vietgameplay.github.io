// Explainer video: text on the left, one visual on the right, a spoken line per shot, one of our apps at the end.
// Load /apps.js and outro.js first, then call slides(SHOTS, END, VIS, app, seconds).
// SHOTS: [start, spoken line, label, heading, line under it, visual id, argument for the visual]
// VIS: { id: [html, (element, seconds into the shot, argument) => animate] }
const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 4);
document.head.insertAdjacentHTML('beforeend', `<style>
body{display:block;padding:0;margin:0;width:1920px;height:1080px;overflow:hidden;background:#141a47;color:#fff;position:relative;font-family:"Be Vietnam Pro"}
body::before{display:none} body>*{position:absolute}
#txt{left:110px;top:0;width:690px;height:1060px;display:flex;flex-direction:column;justify-content:center}
#label{font-size:34px;font-weight:600;color:#ffc81e;height:58px} #H{font-size:92px;line-height:1.05;font-weight:600;letter-spacing:-.04em;margin:0 0 34px} #S{font-size:44px;line-height:1.35;color:#dfe3ff}
#P{left:0;bottom:0;height:10px;background:#ffc81e}
.v{left:890px;top:90px;width:920px;height:890px;display:flex;flex-direction:column;justify-content:center;gap:34px} .v svg{display:block;width:100%}
.card{background:#262e6b;border-radius:36px;padding:42px 48px;font-size:42px;line-height:1.35} .card b{font-weight:600} .card small{display:block;font-size:34px;color:#d5d9f5;margin-top:8px}
.big{font-size:190px;line-height:1;font-weight:600;letter-spacing:-.05em}
.row{font-size:38px;line-height:1.3} .row i{display:flex;align-items:center;gap:22px;font-style:normal;font-weight:600;margin-top:10px} .row u{display:block;height:50px;border-radius:0 12px 12px 0;background:#6fa8ff}
.src{font-size:28px;color:#d5d9f5}
.v:has(.row:nth-child(6)){gap:12px}
.tr{display:flex;justify-content:space-between;gap:30px;padding:20px 40px;border-radius:26px;font-size:36px} .v:has(.tr){gap:16px}
</style>`);
// Bars: rows of [label, value, text]. The argument lists the rows to keep bright; empty means all.
const bars = (rows, max, src) => [rows.map(r => `<div class="row">${r[0]}<i><u></u><span>${r[2]}</span></i></div>`).join('') + `<div class="src">${src}</div>`,
  (el, q, on) => [...el.querySelectorAll('.row')].forEach((r, i) => {
    r.querySelector('u').style.width = 640 * rows[i][1] / max * ease((q - .4 - i * .18) / 1) + 'px';
    r.style.opacity = !on || on.includes(i) ? 1 : .35;
  })];
// Cards that arrive one after another.
const cards = (list, gap = 1.2) => [list.map(c => `<div class="card">${c}</div>`).join(''),
  (el, q) => [...el.children].forEach((c, i) => { const k = ease((q - .4 - i * gap) / .6); c.style.opacity = k; c.style.transform = `translateY(${50 * (1 - k)}px)`; })];
// Rows of [left, right]. The argument lists the rows to keep bright; empty means all.
const table = (rows, gap = .15) => [rows.map(r => `<div class="card tr"><b>${r[0]}</b><span>${r[1]}</span></div>`).join(''),
  (el, q, on) => [...el.children].forEach((c, i) => { const k = ease((q - .3 - i * gap) / .6); c.style.opacity = k * (!on || on.includes(i) ? 1 : .35); c.style.transform = `translateY(${40 * (1 - k)}px)`; })];
const big = (number, text) => [`<div class="big">${number}</div><div class="card">${text}</div>`, (el, q) => { el.firstChild.style.transform = `translateY(${60 * (1 - ease(q / .8))}px)`; }];

function slides(SHOTS, END, VIS, app, seconds) {
  document.body.insertAdjacentHTML('beforeend', '<div id="txt"><div id="label"></div><div id="H"></div><div id="S"></div></div><div id="P"></div>' + Object.entries(VIS).map(([k, v]) => `<div class="v" id="v-${k}">${v[0]}</div>`).join(''));
  document.body.append(app.el);
  const $ = i => document.getElementById(i), rise = (el, k) => { el.style.opacity = k; el.style.transform = `translateY(${50 * (1 - k)}px)`; };
  window.DURATION = seconds;
  window.SAY = [...SHOTS.map(s => s.slice(0, 2)), ...END];
  window.seek = t => {
    const i = Math.max(0, SHOTS.findLastIndex(s => t >= s[0] - .3)), s = SHOTS[i], p = SHOTS[i - 1] || [], q = t - s[0] + .3;
    $('label').textContent = s[2]; $('H').textContent = s[3]; $('S').textContent = s[4];
    rise($('H'), p[3] === s[3] ? 1 : ease(q / .6)); rise($('S'), p[4] === s[4] ? 1 : ease((q - .12) / .6));
    for (const k in VIS) {
      const el = $('v-' + k), on = k === s[5];
      el.style.visibility = on ? 'visible' : 'hidden';
      if (!on) continue;
      let from = i; while (from && SHOTS[from - 1][5] === k) from--;   // a visual kept over several shots does not restart
      rise(el, ease((t - SHOTS[from][0] + .3) / .6));
      VIS[k][1](el, t - SHOTS[from][0] + .3, s[6]);
    }
    $('P').style.width = t / seconds * 1920 + 'px';
    app(t);
  };
  seek(0);
}
