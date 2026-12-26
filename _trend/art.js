// Original illustrations shared by the post images and the video. No photos, no real people.
const NIGHT = { sky: ['#0b1230', '#27365f'], far: '#1a2547', near: '#111a36', win: '#5b6c9c', skin: '#8d93ad', hair: '#12162a', coat: '#26304f', shirt: '#4a5678', orb: '#c9d4f2', ink: '#0b1020' };
const DAWN = { sky: ['#ff9d5c', '#ffe3a1'], far: '#e58a63', near: '#b85c4a', win: '#ffe9a8', skin: '#f2b48c', hair: '#4a2a22', coat: '#e2483d', shirt: '#fff3da', orb: '#fff6cf', ink: '#4a2a22' };

// One 1080 x 1920 scene. Same geometry for both palettes, so the halves line up.
function scene(p, happy, id) {
  const b = [[0, 900, 190], [170, 760, 170], [330, 980, 150], [650, 860, 160], [790, 700, 180], [950, 940, 150]];
  const far = b.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="1100" fill="${p.far}"/>` +
    Array.from({ length: 12 }, (_, i) => `<rect x="${x + 28 + i % 3 * 46}" y="${y + 50 + Math.floor(i / 3) * 90}" width="24" height="40" fill="${p.win}" opacity="${(i * 7 + x) % 5 ? .55 : .12}"/>`).join('')).join('');
  const rain = happy ? '' : Array.from({ length: 46 }, (_, i) => {
    const x = i * 173 % 1120, y = i * 397 % 1850;
    return `<path d="M${x} ${y}l-14 58" stroke="#a9b8e6" stroke-width="4" stroke-linecap="round" opacity=".35"/>`;
  }).join('');
  return `<svg viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="sky${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient></defs>
  <rect width="1080" height="1920" fill="url(#sky${id})"/>
  <circle cx="${happy ? 830 : 240}" cy="520" r="${happy ? 150 : 84}" fill="${p.orb}"/>${far}
  <rect y="1500" width="1080" height="420" fill="${p.near}"/>${rain}
  <path d="M210 1920c0-330 90-470 250-520h160c160 50 250 190 250 520z" fill="${p.coat}"/>
  <path d="M450 1400l90 150 90-150z" fill="${p.shirt}"/>
  <path d="M430 1392l110 178-70 120-110-250zM650 1392l-110 178 70 120 110-250z" fill="${p.coat}" stroke="${p.ink}" stroke-opacity=".25" stroke-width="6"/>
  <rect x="470" y="1240" width="140" height="190" rx="60" fill="${p.skin}"/>
  <path d="M470 1330q70 60 140 0v30q-70 60-140 0z" fill="#000" opacity=".14"/>
  <ellipse cx="540" cy="1120" rx="158" ry="196" fill="${p.skin}"/>
  <path d="M372 1130c-30-210 60-300 168-300s198 90 168 300c-14-90-50-140-90-160-60 34-150 34-196 6-24 28-40 74-50 154z" fill="${p.hair}"/>
  ${happy ? `<path d="M448 1132q26-30 52 0M580 1132q26-30 52 0" stroke="${p.ink}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M474 1214q66 74 132 0z" fill="${p.ink}"/>`
    : `<path d="M448 1128h52M580 1128h52" stroke="${p.ink}" stroke-width="11" stroke-linecap="round"/><path d="M496 1232q44-18 88 0" stroke="${p.ink}" stroke-width="11" fill="none" stroke-linecap="round"/>`}
  </svg>`;
}
const nightScene = () => scene(NIGHT, false, 'n' + (scene.n = (scene.n || 0) + 1));
const dawnScene = () => scene(DAWN, true, 'd' + (scene.n = (scene.n || 0) + 1));

// Low-key studio bust, lit from the left.
const studio = (name = '') => `<svg viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="lit" x1="0" x2="1"><stop stop-color="#f1f1f1"/><stop offset=".42" stop-color="#9a9a9a"/><stop offset=".62" stop-color="#2b2b2b"/><stop offset="1" stop-color="#101010"/></linearGradient>
    <linearGradient id="cloth" x1="0" x2="1"><stop stop-color="#4b4b4b"/><stop offset=".4" stop-color="#1c1c1c"/><stop offset="1" stop-color="#0b0b0b"/></linearGradient>
    <radialGradient id="glow" cx=".55" cy=".4" r=".6"><stop stop-color="#2c2c2c"/><stop offset="1" stop-color="#070707"/></radialGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#glow)"/>
  <path d="M560 675c10-130 80-180 190-205h100c110 25 190 80 200 205z" fill="url(#cloth)"/>
  <path d="M740 470c10-30 10-60 8-90h104c-2 30 0 60 10 90-30 40-92 40-122 0z" fill="url(#lit)"/>
  <ellipse cx="800" cy="280" rx="96" ry="124" fill="url(#lit)"/>
  <path d="M694 300c-24-150 40-204 110-204 84 0 128 70 102 220-6-70-24-108-46-126-50 24-110 20-140-6-16 26-22 60-26 116z" fill="#141414" stroke="#6a6a6a" stroke-opacity=".5" stroke-width="2"/>
  <path d="M744 288q16-9 32 0M826 288q16-9 32 0M772 350q28 8 56 0" stroke="#050505" stroke-width="5" fill="none" stroke-linecap="round"/>
  <text x="300" y="330" fill="#fff" font-family="Be Vietnam Pro" font-size="34" letter-spacing="16" text-anchor="middle">${name}</text>
  ${name && '<path d="M190 362h220" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>'}
</svg>`;
