/* VietGamePlay landing page */
(() => {
  const $ = s => document.querySelector(s);
  const field = $('.field');
  const dialog = $('.detail');
  const shots = $('.d-shots');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 860px)');
  const icon = app => `apps/${app.slug}/icon.webp`;

  // This app sits in the middle of the wall, 1.2 times the size of the other double tiles.
  const CENTRE = 'keyboard-mapper', CENTRE_SCALE = 1.2, GAP = .13;
  // How far the wall opens up around it, in cells.
  const ROOM = (CENTRE_SCALE - 1) * (2 - GAP);

  // Apps that get a double-size tile, in order of preference.
  const FEATURED = ['keyboard-mapper', 'blox-strike', 'poker-x-joker', 'candle', 'cleanai', 'key-mapper-pro',
    'football-cup', 'campose', 'capsa-susun', 'sat-hach-lai-xe', 'japanese-alphabet', 'tongits', 'dmv-practice', 'beauty-ai'];

  /* ---------- tiles ---------- */
  const tiles = APPS.map((app, i) => {
    const a = document.createElement('a');
    a.className = 'tile';
    a.href = '#' + app.slug;
    a.style.setProperty('--d', `${(i * 37) % 27 * 22}ms`);
    a.style.setProperty('--r', `${(i * 53) % 80 - 40}deg`);
    a.innerHTML = '<span class="drop"><img alt="" width="384" height="384"><span class="label"></span></span>';
    a.querySelector('img').src = icon(app);
    a.querySelector('.label').textContent = app.short;
    a.title = app.name;
    a.app = app;
    return a;
  });
  field.replaceChildren(...tiles);

  /* ---------- layout ----------
     n apps, L of them double size, fill a cols × rows rectangle exactly when n + 3L = cols × rows.
     Choose the rectangle that gives the biggest icons. */
  function choose(n, W, H, label, centred) {
    let best = null;
    const [from, to] = small.matches ? [n < 8 ? 3 : 4, n < 8 ? 3 : 4] : [3, 12];
    for (let cols = from; cols <= to; cols++) {
      for (let rows = 2; rows <= 14; rows++) {
        const big = (cols * rows - n) / 3;
        if (big !== Math.floor(big) || big < Math.max(1, n / (small.matches ? 9 : 6)) || big > n / 3 + 1) continue;
        const spots = place(cols, rows, big, centred);
        if (!spots) continue;
        const w = Math.min(W / (cols + (centred ? ROOM : 0)), small.matches ? Infinity : (H - rows * label) / (rows + (centred ? ROOM : 0)), 210);
        // small screens: prefer the shorter wall
        if (!best || w > best.w || (small.matches && w === best.w && rows < best.rows)) best = { cols, rows, spots, w };
      }
    }
    return best;
  }

  // Spread the double tiles out: try seeded random placements, keep the one with the widest gaps.
  // With a centre app, its spot comes first and is fixed; on phones it stays high enough to see at once.
  function place(cols, rows, count, centred) {
    let seed = cols * 31 + rows * 7 + count, best = null, bestGap = 0;
    const rnd = m => (seed = (seed * 16807) % 2147483647) % m;
    for (let t = 0; t < 300; t++) {
      const spots = centred ? [[Math.floor((cols - 2) / 2), small.matches ? 1 : Math.round((rows - 2) / 2)]] : [];
      let gap = 99;
      for (let k = spots.length, tries = 0; k < count && tries < 60; tries++) {
        const s = [rnd(cols - 1), rnd(rows - 1)];
        const near = Math.min(99, ...spots.map(o => Math.max(Math.abs(o[0] - s[0]), Math.abs(o[1] - s[1])) < 2
          ? 0 : Math.hypot(o[0] - s[0], o[1] - s[1])));
        if (!near) continue;
        gap = Math.min(gap, near);
        spots.push(s);
        k++;
      }
      if (spots.length === count && gap > bestGap) { best = spots; bestGap = gap; }
    }
    return best;
  }

  let filter = 'all';
  const matches = app => filter === 'all' || app.cat === filter ||
    (filter === 'android' && app.play) || (filter === 'apple' && (app.ios || app.mac));

  function layout() {
    const shown = tiles.filter(t => matches(t.app));
    tiles.forEach(t => { t.hidden = !shown.includes(t); });
    const label = 24;
    const W = field.clientWidth, H = field.clientHeight;
    const centred = shown.some(t => t.app.slug === CENTRE);
    const { cols, rows, spots, w } = choose(shown.length, W, H, label, centred);
    const gap = w * GAP, room = centred ? w * ROOM : 0;
    const h = small.matches ? w + label : Math.min((H - room) / rows, (w + label) * 1.12);
    const left = (W - cols * w) / 2, top = small.matches ? room / 2 : Math.max(0, (H - rows * h) / 2);
    field.style.setProperty('--field-h', rows * h + room + 'px');
    // Tiles step away from the centre app to make room for it.
    const push = (at, span, mid) => Math.max(-1, Math.min(1, (at + span / 2 - mid - 1) / 1.5)) * room / 2;

    const rank = t => (FEATURED.indexOf(t.app.slug) + 1) || 99;
    const bigs = [...shown].sort((a, b) => rank(a) - rank(b)).slice(0, spots.length);
    const taken = new Set();
    const put = (t, x, y, span) => {
      t.classList.toggle('big', span === 2);
      const grow = t.app.slug === CENTRE ? room : 0;
      t.style.setProperty('--w', w * span - gap + grow + 'px');
      t.style.setProperty('--x', left + x * w + (gap - grow) / 2 + push(x, span, spots[0][0]) + 'px');
      t.style.setProperty('--y', top + y * h + (gap - grow) / 2 + push(y, span, spots[0][1]) + 'px');
    };
    bigs.forEach((t, i) => {
      const [x, y] = spots[i];
      put(t, x, y, 2);
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([dx, dy]) => taken.add((y + dy) * cols + x + dx));
    });
    let cell = 0;
    shown.filter(t => !bigs.includes(t)).forEach(t => {
      while (taken.has(cell)) cell++;
      put(t, cell % cols, Math.floor(cell / cols), 1);
      cell++;
    });
  }

  document.querySelectorAll('.filters button').forEach(b => b.addEventListener('click', () => {
    filter = b.dataset.filter;
    document.querySelectorAll('.filters button').forEach(o => o.setAttribute('aria-pressed', o === b));
    layout();
  }));
  addEventListener('resize', layout);
  layout();

  // Icons swell as the pointer comes near.
  if (matchMedia('(hover: hover)').matches && !calm.matches) {
    let frame = 0;
    const swell = e => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const boxes = tiles.map(t => t.getBoundingClientRect());
        tiles.forEach((t, i) => {
          const r = boxes[i];
          const d = e ? Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) : 999;
          t.style.setProperty('--near', 1 + .09 * Math.max(0, 1 - d / 260));
        });
      });
    };
    field.addEventListener('pointermove', swell);
    field.addEventListener('pointerleave', () => swell());
  }

  /* ---------- latest blog posts ---------- */
  $('.news ul').replaceChildren(...POSTS.slice(0, 3).map(p => {
    const li = document.createElement('li');
    li.append(link(`blog/${p.slug}.html`, p.title));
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
