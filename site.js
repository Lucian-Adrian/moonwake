/* Moonwake landing page. tide.js draws the lines, kit.js draws the windows; both are shared with the film. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mixn = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seen = (el, on, off = () => {}, o = {}) => new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? on() : off()), o).observe(el);

/* wordmark: the first o is the moon, the second is its reflection */
{
  const R = 50, n = 8; let bars = '';
  for (let i = 0; i < n; i++) {
    const y0 = -R + i * 2 * R / n, h = 2 * R / n * mixn(.86, .42, i / (n - 1)), y = y0 + h / 2, w = Math.sqrt(R * R - y * y);
    bars += `<rect x="${153 - w}" y="${50 + y0}" width="${2 * w}" height="${h}" rx="${h / 2}"><animateTransform attributeName="transform" type="translate" values="${-i * .7} 0;${i * .7} 0;${-i * .7} 0" dur="${3.4 + i * .21}s" repeatCount="indefinite"/></rect>`;
  }
  if (calm) bars = bars.replace(/<animateTransform[^>]*\/>/g, '');
  $$('.mark').forEach(m => m.innerHTML = `m<svg viewBox="0 0 203 100" aria-hidden="true"><circle cx="50" cy="50" r="50"/>${bars}</svg>nwake`);
}

/* hero: the moon follows you, and the lines behind it settle into the picture */
(async () => {
  const hero = $('.hero'), cv = $('#tide'), moon = $('#moon'), NX = 144;
  let T; try { T = Tide(cv, { pitch: 12, extra: 28, nx: NX }) } catch (e) { console.warn(e) }
  if (!T) { hero.classList.add('flat'); moon.style.display = 'none'; hero.style.cursor = 'auto'; return }
  const load = s => new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = no; i.src = s });
  T.add('aurora', await load('a/wide-aurora.webp'));
  cv.addEventListener('webglcontextlost', () => { hero.classList.add('flat'); cv.style.display = 'none' });
  const wake = new Float32Array(NX * T.NL);
  let W, H, crop, rect; const size = () => {
    rect = hero.getBoundingClientRect(); W = rect.width; H = rect.height;
    const d = Math.min(devicePixelRatio || 1, W > 1500 ? 1 : 1.5); cv.width = W * d; cv.height = H * d;
    const ar = W / H; crop = ar > 16 / 9 ? [1920, 1920 / ar] : [1080 * ar, 1080];
  };
  size(); addEventListener('resize', size);
  let tx, ty, held = 0, x = 960, y = 300, vx = 0, vy = 0, last = 0, on = true, t0 = performance.now();
  const point = e => { const r = hero.getBoundingClientRect(); tx = (e.clientX - r.left) / W * crop[0] + 960 - crop[0] / 2; ty = (e.clientY - r.top) / H * crop[1] + 540 - crop[1] / 2; held = performance.now() };
  hero.addEventListener('pointermove', point); hero.addEventListener('pointerdown', point);
  $$('a,button', hero).forEach(b => b.style.cursor = 'pointer');
  const g = (d, w) => Math.exp(-d * d / (w * w));
  function frame(now) {
    const t = (now - t0) / 1000, dt = Math.min(.04, (now - last) / 1000 || .016); last = now;
    if (now - held > 4000 || !held) { tx = 960 + crop[0] * .33 * Math.sin(t * .42 - .9); ty = 330 + 120 * Math.sin(t * .67) }
    vx += ((tx - x) * 38 - vx * 11) * dt; vy += ((ty - y) * 38 - vy * 11) * dt; x += vx * dt; y += vy * dt;
    const keep = Math.exp(-dt / 7);
    T.draw({
      a: 'aurora', time: t, hmax: 230, cell(px, py, i, c) {
        const k = Math.round(px / 1920 * (NX - 1)) + i * NX, dx = px - x, dy = py - y;
        let w = wake[k] * keep; const touch = g(dx, 230) * g(dy, 330) * 1.25; if (touch > w) w += (touch - w) * Math.min(1, dt * 5); wake[k] = w;
        const f = clamp((w - .25) / .6), s = f * f * (3 - 2 * f), near = g(dx, 330);
        const n = Math.sin(px * .0042 + py * .011 - t * 1.1) + .6 * Math.sin(px * .0091 - py * .017 + t * 1.7);
        const r = Math.abs(Math.sin(px * .013 + py * .021 + t * .9) + .7 * Math.sin(px * .031 - py * .037 - t * 1.3) + .45 * Math.sin(px * .067 + py * .05 + t * 2.1)) / 1.6;
        c[0] = (1 - s) * (20 * n + near * 105 * r + 26) + s * (1 - s) * 60; c[1] = 1; c[2] = s; c[3] = 1.7 + near * 1.7;
      }
    });
    const mx = (x - 960 + crop[0] / 2) / crop[0] * W, my = (y - 540 + crop[1] / 2) / crop[1] * H;
    moon.style.transform = `translate(${mx}px,${my}px) translate(-50%,-50%)`;
  }
  const loop = now => { if (!on) return; frame(now); requestAnimationFrame(loop) };
  if (calm) { for (let i = 0; i < NX * T.NL; i++) wake[i] = i % NX < NX * .55 ? 1 : 0; x = 1180; frame(t0 + 16); return }
  seen(hero, () => { if (!on) { on = true; requestAnimationFrame(loop) } }, () => on = false);
  document.addEventListener('visibilitychange', () => { if (document.hidden) on = false; else if (hero.getBoundingClientRect().bottom > 0 && !on) { on = true; requestAnimationFrame(loop) } });
  requestAnimationFrame(loop);
})();

/* rocket: every window is a lens on the same rocket. drag one along it */
{
  const lab = $('#lab'), names = TOOLS.map(t => t.slice(0, 4)); let up;
  function build() {
    const tall = innerWidth < 700; if (tall === up) return scale(); up = tall;
    const w = tall ? 900 : 1920, h = tall ? 1760 : 760, rk = tall ? `translate(450 ${h / 2 + 10}) rotate(-90) scale(.98)` : `translate(960 ${h / 2 + 20})`;
    lab.style.setProperty('--w', w); lab.style.setProperty('--h', h);
    const box = names.map((n, i) => tall ? [[70, 150, 90, 170, 110][i], h / 2 + 10 + 790 - (i + 1) * 318 + 4, 680, 304] : [130 + i * 334, [60, 10, 74, 20, 86][i], 318, [610, 700, 600, 690, 580][i]]);
    lab.innerHTML = `<div class="st"><svg width="0" height="0" style="position:absolute">${RK.render.match(/<defs>.*<\/defs>/)[0]}</svg><svg class="ghost" viewBox="0 0 ${w} ${h}"><g transform="${rk}" opacity=".28">${RK.draw.replace('#dfe9ff', '#0b0d14').replace(/<g fill="#dfe9ff".*$/, '')}</g></svg>` +
      names.map(([n, k, bg, fg], i) => { const [l, t, ww, hh] = box[i]; return `<div class="vw" data-l="${l}" data-t="${t}" style="left:${l}px;top:${t}px;width:${ww}px;height:${hh}px;background:${bg};color:${fg}"><div class="hh"><i></i><i></i><i></i><span>${n}</span></div><svg width="${w}" height="${h}" style="left:0;top:0"><g transform="${rk}" class="k${k}">${RK[k]}</g></svg></div>` }).join('') + '</div>';
    let z = 5; const ws = $$('.vw', lab).map((el, i) => ({ el, sv: $('svg', el), l: +el.dataset.l, t: +el.dataset.t, x: 0, y: calm ? 0 : (i % 2 ? -900 : 900), vx: 0, vy: 0, tx: 0, ty: calm ? 0 : (i % 2 ? -900 : 900), i }));
    const put = o => { o.el.style.transform = `translate(${o.x}px,${o.y}px)`; o.sv.style.transform = `translate(${-o.l - o.x}px,${-o.t - o.y}px)` };
    ws.forEach(put); let run = false, prev = 0;
    const step = now => { const dt = Math.min(.03, (now - prev) / 1000 || .016); prev = now; let live = false; for (const o of ws) { if (o.drag) { live = true } else { o.vx += ((o.tx - o.x) * 150 - o.vx * 17) * dt; o.vy += ((o.ty - o.y) * 150 - o.vy * 17) * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (Math.abs(o.vx) + Math.abs(o.vy) + Math.abs(o.tx - o.x) + Math.abs(o.ty - o.y) > .3) live = true; else { o.x = o.tx; o.y = o.ty } } put(o) } run = live; if (live) requestAnimationFrame(step) };
    const go = () => { if (!run) { run = true; prev = 0; requestAnimationFrame(step) } };
    seen(lab, () => ws.forEach(o => setTimeout(() => { if (o.ty) { o.ty = 0; go() } }, 120 + o.i * 110)), undefined, { threshold: .15 });
    ws.forEach(o => {
      o.el.addEventListener('pointerdown', e => { if (e.button) return; const s = +lab.style.getPropertyValue('--s'), ox = e.clientX - o.x * s, oy = e.clientY - o.y * s; o.el.setPointerCapture(e.pointerId); o.drag = true; o.el.classList.add('on'); o.el.style.zIndex = ++z; go();
        const mv = e => { o.x = (e.clientX - ox) / s; o.y = (e.clientY - oy) / s };
        const end = () => { o.drag = false; o.tx = o.x; o.ty = o.y; o.vx = o.vy = 0; o.el.classList.remove('on'); o.el.removeEventListener('pointermove', mv); go() };
        o.el.addEventListener('pointermove', mv); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => o.el.addEventListener(n, end, { once: true })) });
      o.el.addEventListener('dblclick', () => { o.tx = o.ty = 0; go() });
    });
    scale();
  }
  const scale = () => lab.style.setProperty('--s', document.documentElement.clientWidth / +lab.style.getPropertyValue('--w'));
  build(); addEventListener('resize', build);
}

/* stash: a project is a line, a line is a project */
{
  const ROW = { dawn: .61, day: .44, dusk: .61, dunes: .65, aurora: .54 }, box = $('#lines');
  const shell = `<div class="win" style="left:150px;top:120px;width:1000px;height:640px;background:#14161e"><div class="hd"><span class="rb">${ic('x', 12)}</span><span style="flex:1;text-align:center;margin-right:30px;opacity:.75">Position 14</span></div><div class="a" style="inset:45px 0 0 0;background:#1a1420;display:grid;place-items:center"><svg width="560" height="560" viewBox="0 0 8 8">${Array.from({ length: 64 }, (_, i) => `<rect x="${i % 8}" y="${i >> 3}" width="1" height="1" fill="${(i + (i >> 3)) % 2 ? '#7d3b2a' : '#f1d3b0'}"/>`).join('')}${[[4, 7, '#f3efe6'], [3, 4, '#f3efe6'], [6, 5, '#f3efe6'], [5, 6, '#f3efe6'], [4, 0, '#16121c'], [3, 3, '#16121c'], [2, 2, '#16121c'], [6, 1, '#16121c']].map(([x, y, c]) => `<circle cx="${x + .5}" cy="${y + .5}" r=".31" fill="${c}"/>`).join('')}</svg></div></div>`
    + W2('Evaluation', 'left:1210px;top:250px;width:560px;height:360px', '#f1d3b0', '#3a1a10', V(560, 320, `<path d="M0 170C60 160 90 190 140 150S230 200 290 120S400 130 440 80S520 60 560 40V320H0Z" fill="#7d3b2a"/>`));
  const items = [WORLDS[0], ['Chess engine', 'dunes', shell], WORLDS[1], WORLDS[2]];
  box.innerHTML = items.map(([n, w, b]) => `<div class="ln"><button aria-expanded="false"><span>${n}</span></button><div class="fold"><div class="world" style="background-image:url(a/wide-${w}.webp)" inert>${b}</div><div class="strip" style="background-image:url(a/wide-${w}.webp);background-position:0 calc(${-ROW[w]}*56.25vw)"></div></div></div>`).join('');
  const all = $$('.ln', box), ws = () => box.style.setProperty('--ws', Math.max(document.documentElement.clientWidth / 1920, 0));
  ws(); addEventListener('resize', ws);
  const toggle = (l, v = !l.classList.contains('open')) => all.forEach(o => { const s = o === l && v; o.classList.toggle('open', s); $('button', o).setAttribute('aria-expanded', s) });
  all.forEach(l => { $('button', l).onclick = () => toggle(l); $('.fold', l).onclick = () => toggle(l) });
  let first = true; seen(box, () => { if (first) { first = false; setTimeout(() => all.some(l => l.classList.contains('open')) || toggle(all[0], true), 350) } }, undefined, { rootMargin: '0px 0px -35% 0px' });
}

/* design: one slider moves the sky and every colour that depends on it */
{
  const skies = [['dawn', '#ffab7a'], ['day', '#ffd166'], ['dunes', '#ff7a3d'], ['dusk', '#ff7f96'], ['aurora', '#58d68d']], d = $('#desk'), hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  d.innerHTML = skies.map(([n]) => `<div class="sky" style="background-image:url(a/wide-${n}.webp)"></div>`).join('') + U.bar('09:41', 0, 'Files') + U.dock([0, 1, 2], 'left:780px;top:985px') + U.look('left:1060px;top:190px;width:700px;height:440px', 'orbit') + U.pics('left:160px;top:150px;width:940px;height:640px', 3, 9) + U.note('left:930px;top:470px;width:560px;height:440px');
  $$('img', d).forEach(i => i.alt = ''); d.inert = true;
  const S = $$('.sky', d), sky = $('#sky');
  const set = () => { const v = +sky.value, i = Math.min(3, Math.floor(v)), k = v - i, a = hx(skies[i][1]), b = hx(skies[i + 1][1]); S.forEach((e, j) => e.style.opacity = j <= i ? 1 : j === i + 1 ? k : 0); d.style.setProperty('--ac', `rgb(${a.map((c, j) => Math.round(mixn(c, b[j], k)))})`); sky.setAttribute('aria-valuetext', skies[Math.round(v)][0]) };
  sky.addEventListener('input', set); set();
  const fit = () => d.style.setProperty('--ds', d.parentNode.clientWidth / 1920); fit(); addEventListener('resize', fit);
}

/* film */
{
  const p = $('#player'), v = $('video', p);
  $$('[data-film]').forEach(b => b.onclick = () => { p.showModal(); v.currentTime = 0; v.play().catch(() => {}) });
  $('[data-close]', p).onclick = () => p.close(); p.addEventListener('close', () => v.pause());
}
