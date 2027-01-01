/* VietGamePlay landing page */
(() => {
  const $ = s => document.querySelector(s);
  const field = $('.field');
  const dialog = $('.detail');
  const shots = $('.d-shots');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const icon = app => `apps/${app.slug}/icon.webp`;

  // One block per kind of app, in three columns. The lead app comes first and bigger.
  const COLUMNS = [
    [['games', 'Games', 'blox-strike'], ['sports', 'Sports']],
    [['keys', 'Keyboard & touch', 'keyboard-mapper'], ['fun', 'Photo & fun', 'candle']],
    [['kids', 'Kids Learning', 'capyrun'], ['learn', 'Learning'], ['phone', 'Phone tools'], ['mac', 'Mac apps']],
  ];
  const KEYS = ['keyboard-mapper', 'key-mapper-pro', 'keyboard-mapper-tv', 'auto-clicker'];
  const blockOf = app => app.cat !== 'tools' ? app.cat : app.mac ? 'mac' : KEYS.includes(app.slug) ? 'keys' : 'phone';

  /* ---------- tiles ---------- */
  const tiles = [];
  function tile(app, lead) {
    const a = document.createElement('a');
    a.className = 'tile' + (lead ? ' lead' : '');
    a.href = '#' + app.slug;
    a.innerHTML = '<img alt="" width="384" height="384"><span class="text"><span class="label"></span><span class="line"></span></span>';
    a.querySelector('img').src = icon(app);
    a.querySelector('.label').textContent = app.short;
    a.querySelector('.line').textContent = app.tagline;
    a.title = app.name;
    a.app = app;
    tiles.push(a);
    return a;
  }
  field.replaceChildren(...COLUMNS.map(blocks => {
    const col = document.createElement('div');
    col.className = 'col';
    col.append(...blocks.map(([id, title, lead]) => {
      const block = document.createElement('section');
      block.className = 'block ' + id;
      const h = document.createElement('h2');
      h.textContent = title;
      const list = document.createElement('div');
      list.className = 'apps';
      list.append(...APPS.filter(app => blockOf(app) === id)
        .sort((a, b) => (b.slug === lead) - (a.slug === lead))
        .map(app => tile(app, app.slug === lead)));
      block.append(h, list);
      return block;
    }));
    return col;
  }));

  /* ---------- filters: the blocks stay put, the other apps step back ---------- */
  let filter = 'all';
  const matches = app => filter === 'all' || app.cat === filter ||
    (filter === 'android' && app.play) || (filter === 'ios' && app.ios) || (filter === 'mac' && app.mac);

  document.querySelectorAll('.filters button').forEach(b => b.addEventListener('click', () => {
    filter = b.dataset.filter;
    document.querySelectorAll('.filters button').forEach(o => o.setAttribute('aria-pressed', o === b));
    tiles.forEach(t => { t.inert = !matches(t.app); });
  }));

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
