/* VietGamePlay landing page */
(() => {
  const $ = s => document.querySelector(s);
  const field = $('.field');
  const dialog = $('.detail');
  const shots = $('.d-shots');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 860px)');
  const icon = app => `apps/${app.slug}/icon.webp`;

  // This app sits in the light at the centre. The others circle it on two orbits.
  const CENTRE = 'keyboard-mapper';

  // Apps that get the bigger inner orbit, in order of preference.
  const FEATURED = [CENTRE, 'blox-strike', 'poker-x-joker', 'candle', 'cleanai', 'key-mapper-pro',
    'football-cup', 'campose', 'capsa-susun', 'sat-hach-lai-xe', 'japanese-alphabet', 'tongits', 'dmv-practice', 'beauty-ai'];
  const rank = t => (FEATURED.indexOf(t.app.slug) + 1) || 99;

  /* ---------- tiles ---------- */
  const tiles = APPS.map(app => {
    const a = document.createElement('a');
    a.className = 'tile';
    a.href = '#' + app.slug;
    a.innerHTML = '<img alt="" width="384" height="384"><span class="label"></span>';
    a.querySelector('img').src = icon(app);
    a.querySelector('.label').textContent = app.short;
    a.title = app.name;
    a.app = app;
    return a;
  });
  const sky = document.createElement('canvas');
  const ctx = sky.getContext('2d');
  field.replaceChildren(sky, ...tiles);

  /* ---------- orbits ---------- */
  // Points at equal distances along a rounded loop. A higher n makes it squarer, which suits phones.
  function loop(rx, ry, n) {
    const raw = Array.from({ length: 721 }, (_, i) => {
      const a = i / 720 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
      return [rx * Math.sign(c) * Math.abs(c) ** (2 / n), ry * Math.sign(s) * Math.abs(s) ** (2 / n)];
    });
    const dist = [0];
    for (let i = 1; i < raw.length; i++) dist.push(dist[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    const length = dist[720];
    let j = 1;
    const points = Array.from({ length: 360 }, (_, i) => {
      const d = i / 360 * length;
      while (dist[j] < d) j++;
      const k = (d - dist[j - 1]) / (dist[j] - dist[j - 1] || 1);
      return raw[j].map((v, q) => raw[j - 1][q] + (v - raw[j - 1][q]) * k);
    });
    const at = f => {
      const p = (f % 1 + 1) % 1 * 360, i = Math.floor(p), k = p - i, b = points[(i + 1) % 360];
      return points[i].map((v, q) => v + (b[q] - v) * k);
    };
    return { points, length, at };
  }

  let filter = 'all';
  const matches = app => filter === 'all' || app.cat === filter ||
    (filter === 'android' && app.play) || (filter === 'apple' && (app.ios || app.mac));

  let W, H, rings = [], centre;
  function layout() {
    const shown = tiles.filter(t => matches(t.app)).sort((a, b) => rank(a) - rank(b));
    tiles.forEach(t => { t.hidden = !shown.includes(t); });
    const phone = small.matches;
    W = field.clientWidth; H = field.clientHeight;
    const ry = H / 2 - 52, rx = Math.min(W / 2 - (phone ? 28 : 42), ry * 1.4), S = Math.min(rx, ry);
    const n = phone ? 4 : 2.7;

    centre = shown[0];
    const rest = shown.slice(1);
    const split = rest.length > 9 ? Math.round(rest.length * (phone ? .35 : .31)) : 0;
    const ring = (list, k, ky, cap, speed) => {
      const path = loop(rx * k, ry * ky, n);
      return { ...path, list, speed, size: Math.min(cap, path.length / list.length - 40) };
    };
    rings = split
      ? [ring(rest.slice(0, split), phone ? .53 : .58, phone ? .64 : .58, phone ? W * .14 : S * .29, -1 / 200), ring(rest.slice(split), 1, 1, phone ? W * .14 : S * .21, 1 / 260)]
      : [ring(rest, phone ? .88 : .8, phone ? .7 : .8, phone ? 72 : S * .34, 1 / 220)];
    centre.style.setProperty('--w', (phone ? W * (split ? .24 : .32) : S * .48) + 'px');
    rings.forEach(r => r.list.forEach(t => t.style.setProperty('--w', r.size + 'px')));
    tiles.forEach(t => t.classList.toggle('centre', t === centre));

    const dpr = Math.min(2, devicePixelRatio);
    sky.width = innerWidth * dpr;
    sky.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (calm.matches) draw(0);
  }

  /* ---------- one frame ---------- */
  const dust = Array.from({ length: 150 }, () => ({ a: Math.random() * 7, d: Math.random(), r: .4 + Math.random() * 1.1, p: Math.random() * 7 }));
  let lit = null, beam = 0, speed = 1, turn = 0;

  function draw(dt) {
    speed += ((lit ? 0 : 1) - speed) * Math.min(1, dt * 5);
    turn += dt * speed;
    const ease = calm.matches ? 1 : Math.min(1, dt * 4);
    const go = (t, x, y) => {
      t.x = (t.x || 0) + (x - (t.x || 0)) * ease;
      t.y = (t.y || 0) + (y - (t.y || 0)) * ease;
      t.style.transform = `translate(${W / 2 + t.x}px, ${H / 2 + t.y}px)`;
    };
    go(centre, 0, 0);
    rings.forEach(r => r.list.forEach((t, i) => go(t, ...r.at(i / r.list.length + turn * r.speed - .25))));

    // the canvas fills the window, so light and dust reach behind the text as well
    const box = field.getBoundingClientRect(), cx = box.x + W / 2, cy = box.y + H / 2;
    sky.style.setProperty('--cx', cx + 'px');
    sky.style.setProperty('--cy', cy + 'px');
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.fillStyle = '#fff3cf';
    for (const m of dust) {
      const a = m.a + turn * .012 * (1.3 - m.d), d = (.12 + m.d * .95) * Math.max(W, H) * .75;
      ctx.globalAlpha = (.16 + .5 * (1 - m.d)) * (.65 + .35 * Math.sin(turn * .7 + m.p));
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * .8, m.r, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = .16;
    ctx.strokeStyle = '#ffe9b0';
    ctx.lineWidth = 1;
    rings.forEach(r => {
      ctx.beginPath();
      r.points.forEach(p => ctx.lineTo(cx + p[0], cy + p[1]));
      ctx.closePath();
      ctx.stroke();
    });
    // a beam from the centre to the app under the pointer
    beam += ((lit && lit !== centre ? 1 : 0) - beam) * Math.min(1, dt * 7);
    if (lit && lit !== centre) {
      const wide = lit.firstChild.offsetWidth * .5, len = Math.hypot(lit.x, lit.y), nx = -lit.y / len, ny = lit.x / len;
      const g = ctx.createLinearGradient(cx, cy, cx + lit.x, cy + lit.y);
      g.addColorStop(0, '#fff6dc');
      g.addColorStop(1, glow(lit.app));
      ctx.globalAlpha = beam * .6;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + lit.x + nx * wide, cy + lit.y + ny * wide);
      ctx.lineTo(cx + lit.x - nx * wide, cy + lit.y - ny * wide);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // The app's own colour, brightened so that dark ones still shine.
  const glow = app => {
    const rgb = [1, 3, 5].map(i => parseInt(app.bg.slice(i, i + 2), 16)), top = Math.max(...rgb, 1);
    return `rgb(${rgb.map(v => Math.round(v / top * 205 + 50))})`;
  };
  function light(t) {
    lit = t;
    document.body.style.setProperty('--glow', t && t !== centre ? glow(t.app) : '');
  }
  tiles.forEach(t => {
    t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') light(t); });
    t.addEventListener('pointerleave', () => light(null));
    t.addEventListener('focus', () => { if (t.matches(':focus-visible')) light(t); });
    t.addEventListener('blur', () => light(null));
  });

  document.querySelectorAll('.filters button').forEach(b => b.addEventListener('click', () => {
    filter = b.dataset.filter;
    document.querySelectorAll('.filters button').forEach(o => o.setAttribute('aria-pressed', o === b));
    layout();
  }));
  addEventListener('resize', layout);
  layout();
  if (calm.matches) addEventListener('scroll', () => draw(0));
  else {
    let last = performance.now();
    requestAnimationFrame(function frame(now) {
      if (!dialog.open) draw(Math.min(.05, Math.max(0, now - last) / 1000));
      last = now;
      requestAnimationFrame(frame);
    });
  }

  /* ---------- latest blog posts ---------- */
  $('.news ul').replaceChildren(...POSTS.slice(0, 4).map(p => {
    const li = document.createElement('li');
    const a = link(`blog/${p.slug}.html`, '');
    const img = new Image(1200, 675);
    img.alt = '';
    img.src = 'blog/img/' + p.cover;
    const title = document.createElement('span');
    title.textContent = p.title;
    a.append(img, title);
    li.append(a);
    return li;
  }));

  /* ---------- app page ---------- */
  let current = null;

  function link(href, text, iconId) {
    const a = document.createElement('a');
    a.href = href;
    if (/^http/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    if (iconId) a.append($(iconId).content.cloneNode(true));
    a.append(text);
    return a;
  }

  function fill(app) {
    dialog.style.setProperty('--bg', app.bg);
    dialog.style.setProperty('--fg', app.fg);
    $('.d-icon').src = icon(app);
    $('#d-name').textContent = app.name;
    $('.d-tag').textContent = app.tagline;
    $('.d-about').textContent = app.about;
    $('.d-features').replaceChildren(...app.features.map(f => {
      const li = document.createElement('li');
      li.textContent = f;
      return li;
    }));
    $('.d-stores').replaceChildren(...[
      app.play && link(app.play, 'Google Play', '#ic-play'),
      app.ios && link(app.ios, 'App Store', '#ic-apple'),
      app.mac && link(app.mac, 'Mac App Store', '#ic-apple'),
    ].filter(Boolean));
    $('.d-links').replaceChildren(...[
      app.more && link(app.more[1], app.more[0]),
      app.privacy && link(app.privacy, 'Privacy policy'),
    ].filter(Boolean));

    const [w, h] = app.size;
    shots.classList.toggle('wide', w > h);
    shots.replaceChildren(...Array.from({ length: app.shots }, (_, i) => {
      const img = new Image(w, h);
      img.alt = `${app.name} screenshot ${i + 1}`;
      img.src = `apps/${app.slug}/${i + 1}.webp`;
      return img;
    }));
    shots.scrollLeft = 0;
    dialog.scrollTop = 0;
    if (!calm.matches) [...shots.children].forEach((img, i) => img.animate(
      [{ transform: 'translateX(120px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 550, delay: 120 + i * 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
  }

  const tileBox = app => tiles.find(t => t.app === app).querySelector('img').getBoundingClientRect();

  // The app's colour floods out of its icon, and drains back into it.
  function flood(app, closing) {
    const r = tileBox(app);
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const frames = [{ clipPath: `circle(${r.width / 3}px at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }];
    return dialog.animate(closing ? frames.reverse() : frames,
      { duration: closing ? 380 : 600, easing: 'cubic-bezier(.6,0,.2,1)', fill: closing ? 'forwards' : 'none' });
  }

  function open(app) {
    fill(app);
    if (!dialog.open) {
      dialog.showModal();
      if (!calm.matches) {
        flood(app);
        const from = tileBox(app), to = $('.d-icon').getBoundingClientRect();
        dialog.classList.add('flying');
        $('.d-icon').animate([
          { transformOrigin: '0 0', transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width})` },
          { transformOrigin: '0 0', transform: 'none' },
        ], { duration: 600, easing: 'cubic-bezier(.3,1.2,.4,1)' }).onfinish = () => dialog.classList.remove('flying');
      }
    }
    current = app;
    document.title = `${app.name} | VietGamePlay`;
  }

  async function close() {
    const app = current;
    current = null;
    document.title = home;
    if (!calm.matches) {
      const anim = flood(app, true);
      await anim.finished;
      if (!current) dialog.close();
      anim.cancel();
    } else dialog.close();
  }

  // The URL hash decides what is open, so Back works and every app has its own link.
  const home = document.title;
  function route() {
    const app = APPS.find(a => a.slug === location.hash.slice(1));
    if (app) open(app);
    else if (current) close();
  }
  const leave = () => { history.pushState(null, '', location.pathname); route(); };
  const step = n => {
    const list = APPS.filter(matches);
    const at = Math.max(0, list.indexOf(current));
    location.hash = list[(at + n + list.length) % list.length].slug;
  };

  $('.d-close').addEventListener('click', leave);
  $('.d-prev').addEventListener('click', () => step(-1));
  $('.d-next').addEventListener('click', () => step(1));
  dialog.addEventListener('cancel', e => { e.preventDefault(); leave(); });
  dialog.addEventListener('keydown', e => {
    if (e.target === shots) return;
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  addEventListener('hashchange', route);
  route();
})();
