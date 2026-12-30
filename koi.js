/* Bassin vu de dessus : fond de galets, eau transparente, reflets, carpes koï et nénuphars. Dessin original, sans image. */
(() => {
  const alea = s => () => (s = s * 16807 % 2147483647) / 2147483647, TAU = Math.PI * 2, calme = matchMedia('(prefers-reduced-motion:reduce)');
  /* reflets de lumière : une tuile sans raccord, calculée une seule fois */
  let tuile;
  function reflets() {
    if (tuile) return tuile;
    const T = 256, n = 5, r = alea(41), P = [], c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = T;
    for (let i = 0; i < n * n; i++) P.push([(i % n + .1 + r() * .8) / n, (Math.floor(i / n) + .1 + r() * .8) / n]);
    const im = x.createImageData(T, T);
    for (let b = 0; b < T; b++) for (let a = 0; a < T; a++) {
      const u = a / T + .02 * Math.sin(b / T * TAU * 2), v = b / T + .02 * Math.sin(a / T * TAU * 2); let d1 = 9, d2 = 9;
      for (const p of P) { let dx = Math.abs(u - p[0]) % 1, dy = Math.abs(v - p[1]) % 1; if (dx > .5) dx = 1 - dx; if (dy > .5) dy = 1 - dy; const d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d } else if (d < d2) d2 = d }
      const k = Math.pow(Math.max(0, 1 - (d2 - d1) * 13), 2.4), i = (b * T + a) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = k * 190;
    }
    x.putImageData(im, 0, 0); return tuile = c;
  }
  /* robes : couleur du corps, taches [position, côté, longueur, largeur, couleur] */
  const ROBES = [
    { c: '#fdf8f1', t: [[.1, 0, .1, .8, '#e0472a'], [.36, .25, .13, .95, '#e0472a'], [.64, -.2, .09, .9, '#e0472a']] },
    { c: '#f0a23a', t: [[.3, 0, .3, .35, '#f9c878']] },
    { c: '#fdf8f1', t: [[.16, -.3, .1, .7, '#e0472a'], [.45, .3, .12, .8, '#e0472a'], [.3, .6, .05, .4, '#23302b'], [.58, -.5, .06, .45, '#23302b'], [.74, .2, .04, .4, '#23302b']] },
    { c: '#e8593a', t: [[.42, 0, .25, .3, '#f6a27f']] },
    { c: '#f7f4ec', t: [[.14, 0, .06, .62, '#dd3f27']] }
  ];
  const LARG = [.52, .78, .92, 1, 1, .95, .85, .72, .58, .45, .34, .25, .19, .16], NP = LARG.length;

  function poisson(i, r, w, h, L) {
    const a = r() * TAU, f = { i, L: L * (1 - i * .055), robe: ROBES[i % ROBES.length], cap: a, v: .8 + r() * .4, ph: r() * 9, w: 0, peur: 0, sens: i % 2 ? 1 : -1, p: [] };
    const x = w * (.24 + .56 * r()), y = h * (.3 + .4 * r()), e = f.L * .072;
    for (let k = 0; k < NP; k++) f.p.push([x - Math.cos(a) * e * k, y - Math.sin(a) * e * k]); f.e = e; return f;
  }
  function nager(f, dt, t, w, h) {
    const q = f.p[0], cx = w / 2, cy = h / 2, rx = Math.max(20, w * .5 - f.L * .55), ry = Math.max(14, h * .5 - f.L * .3), nx = (q[0] - cx) / rx, ny = (q[1] - cy) / ry, d = Math.hypot(nx, ny);
    let but = f.cap + Math.sin(t * .31 + f.ph) * .5 + Math.sin(t * .17 + f.ph * 2) * .4;
    if (d > .72) { const tang = Math.atan2(ny * rx, nx * ry) + f.sens * Math.PI / 2, c = Math.atan2(cy - q[1], cx - q[0]), m = Math.min(1, (d - .72) * 2.4); but = Math.atan2(Math.sin(tang) * (1 - m) + Math.sin(c) * m, Math.cos(tang) * (1 - m) + Math.cos(c) * m) }
    const ec = Math.atan2(Math.sin(but - f.cap), Math.cos(but - f.cap)), vir = 1 + f.peur * 2; f.w += (Math.max(-.7, Math.min(.7, ec)) * vir - f.w) * Math.min(1, dt * 2.2); f.cap += f.w * dt; f.peur = Math.max(0, f.peur - dt * .55);
    const v = f.L * (.2 + f.peur * 1.1) * f.v * (.8 + .3 * Math.sin(t * .5 + f.ph)); f.ph += dt * (.0 + f.peur * 5); f.bat = (f.bat || f.ph) + dt * (3 + f.peur * 9 + Math.abs(f.w));
    q[0] += Math.cos(f.cap) * v * dt; q[1] += Math.sin(f.cap) * v * dt;
    for (let k = 1; k < NP; k++) { const a = f.p[k - 1], b = f.p[k], g = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; b[0] = a[0] + (b[0] - a[0]) / g * f.e; b[1] = a[1] + (b[1] - a[1]) / g * f.e }
  }
  /* colonne ondulante, puis contour */
  function forme(f) {
    const S = f.p.map((q, k) => { const a = f.p[Math.max(0, k - 1)], b = f.p[Math.min(NP - 1, k + 1)], g = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, ux = (a[0] - b[0]) / g, uy = (a[1] - b[1]) / g, o = f.L * .055 * Math.pow(k / NP, 1.6) * Math.sin(f.bat - k * .55); return { x: q[0] - uy * o, y: q[1] + ux * o, ux, uy, l: f.L * .098 * LARG[k] } });
    const G = S.map(s => [s.x - s.uy * s.l, s.y + s.ux * s.l]), D = S.map(s => [s.x + s.uy * s.l, s.y - s.ux * s.l]), n = S[0], nez = [n.x + n.ux * f.L * .045, n.y + n.uy * f.L * .045];
    return { S, pts: [nez, ...G, ...D.reverse()] };
  }
  const lisse = (x, P) => { const n = P.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = m(P[n - 1], P[0]); x.moveTo(d[0], d[1]); for (let i = 0; i < n; i++) { const e = m(P[i], P[(i + 1) % n]); x.quadraticCurveTo(P[i][0], P[i][1], e[0], e[1]) } x.closePath() };
  function nageoires(x, f, S, coul) {
    const L = f.L, ail = (k, cote, ang, lon, lar) => { const s = S[k], bx = s.x - s.uy * s.l * .85 * cote, by = s.y + s.ux * s.l * .85 * cote, a = Math.atan2(s.uy, s.ux) + Math.PI - cote * ang, c = Math.cos(a), n = Math.sin(a), pt = (u, v) => [bx + c * u * L - n * v * L * cote, by + n * u * L + c * v * L * cote]; x.beginPath(); x.moveTo(bx, by); const p = [pt(lon * .5, lar), pt(lon, lar * .75), pt(lon * 1.02, -lar * .1), pt(lon * .5, -lar * .35)]; x.quadraticCurveTo(...p[0], ...p[1]); x.quadraticCurveTo(...pt(lon * 1.15, lar * .3), ...p[2]); x.quadraticCurveTo(...p[3], bx, by); x.fill() };
    const b = Math.sin(f.bat * .55) * .18; x.fillStyle = coul;
    ail(3, 1, .95 + b, .165, .055); ail(3, -1, .95 - b, .165, .055); ail(8, 1, .6 - b * .5, .085, .03); ail(8, -1, .6 + b * .5, .085, .03);
    const z = S[NP - 1], a = Math.atan2(z.uy, z.ux) + Math.PI + Math.sin(f.bat - NP * .55 - .6) * .42, pt = (u, v) => [z.x + Math.cos(a) * u * L - Math.sin(a) * v * L, z.y + Math.sin(a) * u * L + Math.cos(a) * v * L];
    x.beginPath(); x.moveTo(...pt(-.02, .012)); x.bezierCurveTo(...pt(.07, .03), ...pt(.14, .1), ...pt(.24, .095)); x.quadraticCurveTo(...pt(.17, .035), ...pt(.135, 0)); x.quadraticCurveTo(...pt(.17, -.035), ...pt(.24, -.095)); x.bezierCurveTo(...pt(.14, -.1), ...pt(.07, -.03), ...pt(-.02, -.012)); x.fill();
  }
  function peindre(x, f, dpr) {
    const { S, pts } = forme(f), L = f.L, R = f.robe;
    /* ombre portée sur le fond : c'est elle qui rend l'eau transparente */
    x.save(); x.shadowColor = 'rgba(16,52,40,.34)'; x.shadowBlur = 7 * dpr; x.shadowOffsetX = (5000 + L * .1) * dpr; x.shadowOffsetY = L * .2 * dpr; x.translate(-5000, 0); x.beginPath(); lisse(x, pts); x.fill(); nageoires(x, f, S, '#000'); x.restore();
    x.globalAlpha = .62; nageoires(x, f, S, R.c); x.globalAlpha = .3; nageoires(x, f, S, R.t[0][4]); x.globalAlpha = 1;
    x.save(); x.beginPath(); lisse(x, pts); x.fillStyle = R.c; x.fill(); x.clip();
    for (const [t, c, lo, la, co] of R.t) { const k = t * (NP - 1), i = Math.floor(k), s = S[i], u = S[Math.min(NP - 1, i + 1)], m = k - i, l = s.l, px = s.x + (u.x - s.x) * m - s.uy * l * c, py = s.y + (u.y - s.y) * m + s.ux * l * c, a = Math.atan2(s.uy, s.ux); x.fillStyle = co; x.beginPath(); for (let g = 0; g <= 18; g++) { const h = g / 18 * TAU, w = 1 + .16 * Math.sin(h * 3 + t * 20) + .08 * Math.sin(h * 5 + t * 9), A = Math.cos(h) * lo * L * w, B = Math.sin(h) * la * f.L * .098 * w; x.lineTo(px + Math.cos(a) * A - Math.sin(a) * B, py + Math.sin(a) * A + Math.cos(a) * B) } x.fill() }
    x.lineJoin = 'round'; x.beginPath(); lisse(x, pts); x.strokeStyle = 'rgba(70,40,20,.16)'; x.lineWidth = L * .045; x.stroke();
    x.beginPath(); S.slice(1, 11).forEach((s, i) => x[i ? 'lineTo' : 'moveTo'](s.x - s.l * .3, s.y - s.l * .3)); x.strokeStyle = 'rgba(255,255,255,.34)'; x.lineWidth = L * .03; x.lineCap = 'round'; x.stroke(); x.restore();
    x.beginPath(); S.slice(4, 9).forEach((s, i) => x[i ? 'lineTo' : 'moveTo'](s.x, s.y)); x.strokeStyle = 'rgba(90,50,30,.3)'; x.lineWidth = L * .012; x.stroke();
    const o = S[1]; x.fillStyle = '#1b2521'; for (const c of [1, -1]) { x.beginPath(); x.arc(o.x - o.uy * o.l * .72 * c + o.ux * L * .01, o.y + o.ux * o.l * .72 * c + o.uy * L * .01, Math.max(.8, L * .011), 0, TAU); x.fill() }
    const n = S[0]; x.strokeStyle = R.c; x.lineWidth = Math.max(.6, L * .008); for (const c of [1, -1]) { x.beginPath(); x.moveTo(n.x + n.ux * L * .035 - n.uy * L * .02 * c, n.y + n.uy * L * .035 + n.ux * L * .02 * c); x.lineTo(n.x + n.ux * L * .06 - n.uy * L * .05 * c, n.y + n.uy * L * .06 + n.ux * L * .05 * c); x.stroke() }
  }
  function fondDe(w, h, dpr) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), r = alea(97); c.width = w * dpr; c.height = h * dpr; x.scale(dpr, dpr);
    let g = x.createLinearGradient(0, 0, w * .3, h); g.addColorStop(0, '#e6f2eb'); g.addColorStop(.55, '#cde3d7'); g.addColorStop(1, '#b4d4c5'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const C = ['#e9efe6', '#cfdcd0', '#b9ccc0', '#dfe1d3', '#a9bfb3', '#d3d6c8'], n = Math.min(420, w * h / 190);
    for (let i = 0; i < n; i++) { const a = r() * w, b = r() * h, R = 3 + Math.pow(r(), 2.2) * 13, e = .62 + r() * .3, t = r() * 3; x.save(); x.translate(a, b); x.rotate(t); x.globalAlpha = .5; x.fillStyle = 'rgba(40,80,64,.34)'; x.beginPath(); x.ellipse(1, 1.8, R, R * e, 0, 0, TAU); x.fill(); x.globalAlpha = .62; x.fillStyle = C[Math.floor(r() * C.length)]; x.beginPath(); x.ellipse(0, 0, R, R * e, 0, 0, TAU); x.fill(); x.globalAlpha = .3; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-R * .25, -R * e * .3, R * .45, R * e * .3, 0, 0, TAU); x.fill(); x.restore() }
    g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(205,229,217,.5)'); g.addColorStop(1, 'rgba(118,170,146,.5)'); x.fillStyle = g; x.fillRect(0, 0, w, h); return c;
  }
  function feuille(x, [a, b, R, t, fl], k, dpr) {
    x.save(); x.translate(a + Math.sin(k * .4 + a) * 1.6, b + Math.cos(k * .33 + b) * 1.4); x.rotate(t + Math.sin(k * .23 + a) * .05);
    x.save(); x.shadowColor = 'rgba(16,52,40,.36)'; x.shadowBlur = 6 * dpr; x.shadowOffsetX = R * .12 * dpr; x.shadowOffsetY = R * .24 * dpr; const g = x.createRadialGradient(0, 0, R * .1, 0, 0, R); g.addColorStop(0, '#7fae8f'); g.addColorStop(.7, '#3f7d60'); g.addColorStop(1, '#1f5a43'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, .2, TAU - .2); x.closePath(); x.fill(); x.restore();
    x.strokeStyle = 'rgba(232,244,236,.34)'; x.lineWidth = .8; for (let i = 1; i < 9; i++) { const h = .2 + i * (TAU - .4) / 9; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(h) * R * .86, Math.sin(h) * R * .86); x.stroke() }
    if (fl) for (const [n, l, co] of [[8, .62, '#f6cfd6'], [7, .44, '#fbe6e8'], [5, .26, '#fff8f4']]) for (let i = 0; i < n; i++) { x.save(); x.translate(-R * .1, 0); x.rotate(i * TAU / n + l * 3); x.fillStyle = co; x.strokeStyle = 'rgba(190,110,125,.35)'; x.lineWidth = .6; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(R * l * .5, -R * .2, R * l, 0); x.quadraticCurveTo(R * l * .5, R * .2, 0, 0); x.fill(); x.stroke(); x.restore() }
    if (fl) { x.fillStyle = '#e9b949'; x.beginPath(); x.arc(-R * .1, 0, R * .09, 0, TAU); x.fill() } x.restore();
  }

  window.bassin = (toile, combien = 2) => {
    const x = toile.getContext('2d'); let w = 0, h = 0, dpr = 1, fond, koi = [], ondes = [], N = combien, vu = true, t = 3, av = 0, req = 0, nen = [];
    const taille = () => Math.max(62, Math.min(118, h * .62));
    function mesurer() {
      const r = toile.getBoundingClientRect(); if (!r.width || !r.height) return; const nw = Math.round(r.width), nh = Math.round(r.height); if (nw === w && nh === h) return;
      w = nw; h = nh; dpr = Math.min(2, devicePixelRatio || 1); toile.width = w * dpr; toile.height = h * dpr; fond = fondDe(w, h, dpr); koi = []; peupler();
      const u = Math.min(h * .2, 34); nen = [[w - u * 1.1, h * .24, u, 2.6, 1], [w - u * 2.7, h * .1, u * .62, .7, 0], [u * .55, h * .8, u * .85, 5.4, 0]]; if (w > 620) nen.push([w * .56, h * .95, u * .7, 4, 0]);
    }
    function peupler() { const r = alea(173 + koi.length * 31); while (koi.length < N) koi.push(poisson(koi.length, r, w, h, taille())); koi.length = N }
    function dessiner() {
      if (!w) return; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalAlpha = 1; x.drawImage(fond, 0, 0, w, h);
      const T = reflets(), pat = x.createPattern(T, 'repeat'), nappe = (e, a, dx, dy) => { x.save(); x.globalAlpha = a; x.scale(e, e); x.translate(dx, dy); x.fillStyle = pat; x.fillRect(-dx, -dy, w / e, h / e); x.restore() };
      nappe(.72, .3, (t * 7) % 256, (t * 4) % 256); for (const f of koi) peindre(x, f, dpr); nappe(1.05, .22, -(t * 6) % 256, (t * 5) % 256);
      for (const o of ondes) for (const k of [0, .22, .44]) { const g = o.a - k; if (g <= 0 || g > 2.2) continue; x.beginPath(); x.ellipse(o.x, o.y, g * 46, g * 40, 0, 0, TAU); x.strokeStyle = `rgba(255,255,255,${.75 * (1 - g / 2.2)})`; x.lineWidth = 1.6; x.stroke(); x.beginPath(); x.ellipse(o.x, o.y + 1.5, g * 46 + 1.5, g * 40 + 1.5, 0, 0, TAU); x.strokeStyle = `rgba(20,66,50,${.2 * (1 - g / 2.2)})`; x.stroke() }
      for (const n of nen) feuille(x, n, t, dpr);
    }
    function avancer(dt) { t += dt; for (const f of koi) nager(f, dt, t, w, h); ondes = ondes.filter(o => (o.a += dt) < 2.7) }
    const boucle = n => { req = 0; if (!vu || document.hidden || !toile.isConnected) { av = 0; return } if (!av || n - av >= 30) { mesurer(); avancer(av ? Math.min(.06, (n - av) / 1000) : .016); av = n; dessiner() } if (!calme.matches) req = requestAnimationFrame(boucle) };
    const relancer = () => { if (!req) req = requestAnimationFrame(boucle) };
    function goutte(a = w * (.3 + Math.random() * .4), b = h * (.35 + Math.random() * .3)) { if (!w) return; ondes.push({ x: a, y: b, a: .01 }); for (const f of koi) { const q = f.p[0], d = Math.hypot(q[0] - a, q[1] - b); if (d < 170) { f.peur = Math.max(f.peur, 1 - d / 170); if (d < 110) { f.cap = Math.atan2(q[1] - b, q[0] - a) * .5 + f.cap * .5; f.w = 0 } } } relancer() }
    toile.addEventListener('pointerdown', e => { const r = toile.getBoundingClientRect(); goutte(e.clientX - r.left, e.clientY - r.top) });
    new IntersectionObserver(e => { vu = e[0].isIntersecting; if (vu) relancer() }).observe(toile); document.addEventListener('visibilitychange', relancer); addEventListener('resize', relancer);
    mesurer(); if (w) { for (let i = 0; i < 90; i++) avancer(.03); dessiner() } relancer();
    return { nombre(n) { n = Math.max(1, Math.min(ROBES.length, n)); if (n === N) return; N = n; if (w) peupler(); relancer() }, goutte, pas(n) { for (let i = 0; i < n; i++) avancer(.033); dessiner() } };
  };
})();
