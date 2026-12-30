// Nexora Motion drawing kit. A film is a function of time: draw(k, u) paints one frame, u = seconds since the scene began.
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const easeOut = k => 1 - (1 - k) ** 3, easeIn = k => k ** 3;
const easeIO = k => (k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2);
const back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const hash = i => { const v = Math.sin(i * 91.7 + 47.3) * 24634.63; return v - Math.floor(v); };

export class Kit {
  constructor(ctx, film, levels, images) {
    Object.assign(this, { x: ctx, W: film.size[0], H: film.size[1], film, levels, images, t: 0, u: 0, boxes: [], TAU, clamp, lerp, seg, easeOut, easeIn, easeIO, back, hash });
  }
  // ---- time
  /** 0 -> 1 with a small overshoot, starting at scene second `at` */
  pop(at = 0, d = .45) { return this.u < at ? 0 : back(seg(this.u, at, at + d)); }
  /** 0 -> 1 smooth */
  move(at = 0, d = .5) { return easeIO(seg(this.u, at, at + d)); }
  /** visible part of a text that is being typed */
  typed(s, at = 0, d = 1) { return s.slice(0, Math.floor(seg(this.u, at, at + d) * s.length)); }
  /** number that counts from a to b */
  count(a, b, at = 0, d = .8) { return Math.round(lerp(a, b, easeOut(seg(this.u, at, at + d)))); }
  /** loudness of the voice now, 0..1 (0 when there is no voice file) */
  level() { return this.levels?.[Math.round(this.t * 30)] ?? 0; }
  /** mouth opening for a speaker talking between scene seconds a and b */
  talk(a, b) { if (this.u < a || this.u > b) return 0; return this.levels ? this.level() : .35 + .65 * Math.abs(Math.sin(this.u * 17) * Math.sin(this.u * 7.3)); }
  // ---- layout
  /** run fn with the origin moved to x,y, scaled and rotated */
  at(X, Y, fn, scale = 1, rot = 0, alpha = 1) {
    if (scale <= 0 || alpha <= 0) return; const c = this.x;
    c.save(); c.translate(X, Y); c.rotate(rot); c.scale(scale, scale); c.globalAlpha *= clamp(alpha); fn(); c.restore();
  }
  bg(color, dots) {
    const c = this.x; c.fillStyle = color; c.fillRect(-10, -10, this.W + 20, this.H + 20); if (!dots) return;
    c.fillStyle = dots; const g = 84;
    for (let j = -1; j < this.H / g + 1; j++) for (let i = 0; i <= this.W / g; i++) { c.beginPath(); c.arc(i * g + (j & 1) * g / 2, j * g + (this.t * 16) % g, 3 + 1.6 * Math.sin(this.t * 1.7 + i + j * .6), 0, TAU); c.fill(); }
  }
  /** ground from y down to the bottom edge; put it over a person to hide where the body ends */
  floor(y, color) { this.x.fillStyle = color; this.x.fillRect(-10, y, this.W + 20, this.H - y + 20); }
  box(X, Y, w, h, { r = 36, fill = '#fff', stroke, line = 4, shadow } = {}) {
    const c = this.x; c.save(); if (shadow) { c.shadowColor = shadow; c.shadowBlur = 50; c.shadowOffsetY = 18; }
    c.beginPath(); c.roundRect(X - w / 2, Y - h / 2, w, h, Math.min(r, h / 2)); if (fill) { c.fillStyle = fill; c.fill(); } c.shadowColor = 'transparent';
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = line; c.stroke(); } c.restore();
  }
  /** Text centred on x,y. `max` shrinks it to a width. Every text is checked against the phone safe area. */
  text(s, X, Y, size, { color = '#fff', weight = 900, align = 'center', dir, max = this.W - 180, alpha = 1, scale = 1, rot = 0, check = true } = {}) {
    s = String(s); if (!s || alpha <= 0 || scale <= 0) return; const c = this.x;
    c.save(); c.translate(X, Y); c.rotate(rot); c.scale(scale, scale); c.globalAlpha *= clamp(alpha);
    c.font = `${weight} ${size}px Film`; c.textAlign = align; c.textBaseline = 'middle'; c.direction = dir ?? (/[\u0600-\u06ff]/.test(s) ? 'rtl' : 'ltr');
    let w = c.measureText(s).width; if (w > max) { c.scale(max / w, max / w); }
    c.fillStyle = color; c.fillText(s, 0, 0);
    if (check && c.globalAlpha > .5) { const m = c.getTransform(), l = align === 'center' ? -w / 2 : align === 'right' ? -w : 0, P = [[l, -size * .45], [l + w, -size * .45], [l, size * .45], [l + w, size * .45]].map(([a, b]) => [m.a * a + m.c * b + m.e, m.b * a + m.d * b + m.f]); this.boxes.push([s, Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))]); }
    c.restore();
  }
  /** paint a 3D stage (see engine/3d/studio.js) over the frame */
  stage(S, alpha = 1) { S.render(); this.x.save(); this.x.globalAlpha *= alpha; this.x.drawImage(S.canvas, 0, 0, this.W, this.H); this.x.restore(); }
  pill(s, X, Y, size, { fill = '#fff', color = '#111', stroke, scale = 1, pad = .75, shadow, rot = 0 } = {}) {
    if (scale <= 0) return; this.x.font = `900 ${size}px Film`; const w = this.x.measureText(s).width + size * pad * 2;
    this.at(X, Y, () => { this.box(0, 0, w, size * 1.75, { r: size, fill, stroke, shadow }); this.text(s, 0, size * .04, size, { color, max: w }); }, scale, rot);
  }
  image(name, X, Y, w, { r = 0, scale = 1 } = {}) {
    const im = this.images[name]; if (!im || scale <= 0) return; const h = w * im.height / im.width;
    this.at(X, Y, () => { const c = this.x; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); c.clip(); c.drawImage(im, -w / 2, -h / 2, w, h); }, scale);
  }
  burst(X, Y, at, colors, n = 22, far = 520) {
    const k = seg(this.u, at, at + .75); if (k <= 0 || k >= 1) return; const c = this.x;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + hash(i), d = easeOut(k) * far * (.55 + .6 * hash(i + 40)), s = 26 * (1 - k); c.save(); c.translate(X + Math.cos(a) * d, Y + Math.sin(a) * d); c.rotate(a + k * 5); c.fillStyle = colors[i % colors.length]; c.fillRect(-s / 2, -s / 2, s, s); c.restore(); }
  }
  strike(X, Y, w, at, color = '#ff3b4e', line = 14) {
    const k = this.move(at, .25); if (!k) return; const c = this.x; c.strokeStyle = color; c.lineWidth = line; c.lineCap = 'round'; c.beginPath(); c.moveTo(X - w / 2, Y + 14); c.lineTo(X - w / 2 + w * k, Y + 14 - 28 * k); c.stroke();
  }
  /** Chat bubble. side: 'left' | 'right' is where its tail points. Lines are given by you. */
  bubble(lines, X, Y, { size = 58, fill = '#fff', color = '#16181f', side = 'left', scale = 1, w } = {}) {
    if (scale <= 0) return; lines = [].concat(lines); this.x.font = `900 ${size}px Film`;
    const bw = Math.min(this.W - 180, w ?? Math.max(...lines.map(l => this.x.measureText(l).width)) + size * 1.6), h = lines.length * size * 1.4 + size * .9, d = side === 'left' ? -1 : 1;
    this.at(X, Y, () => { this.box(0, 0, bw, h, { r: 54, fill, shadow: '#0005' }); const c = this.x; c.fillStyle = fill; c.beginPath(); c.moveTo(d * bw * .16, h / 2 - 4); c.lineTo(d * bw * .34, h / 2 - 4); c.lineTo(d * bw * .36, h / 2 + 54); c.fill();
      lines.forEach((l, i) => this.text(l, 0, (i - (lines.length - 1) / 2) * size * 1.4, size, { color, max: bw - size })); }, scale);
  }
  /** Phone frame; fn draws inside with 0,0 at the screen centre. */
  phone(X, Y, w, fn, { scale = 1, rot = 0, screen = '#fff' } = {}) {
    const h = w * 2; this.at(X, Y, () => { this.box(0, 0, w + 30, h + 30, { r: 74, fill: '#0c0d12', shadow: '#0007' }); const c = this.x; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 58); c.clip(); c.fillStyle = screen; c.fillRect(-w / 2, -h / 2, w, h); fn(w, h); this.box(0, -h / 2 + 34, w * .3, 30, { r: 15, fill: '#0c0d12' }); }, scale, rot);
  }
  /** Cartoon person, waist up; X,Y is the chin. hair: short | long | scarf. mood: happy | sad | wow. mouth 0..1 */
  person(X, Y, scale = 1, { skin = '#f0b98d', hair = 'short', hairColor = '#2a1c1a', shirt = '#5b5bf0', headphones, mood = 'happy', mouth = 0, look = 0, wave = 0 } = {}) {
    const c = this.x, t = this.t, bob = Math.sin(t * 2.4 + X) * 6, el = (x, y, a, b, f, r = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };
    const shade = 'rgba(60,20,20,.16)';
    this.at(X, Y + bob, () => {
      if (hair === 'long') { c.fillStyle = hairColor; c.beginPath(); c.moveTo(-150, -190); c.bezierCurveTo(-205, -20, -190, 110, -150, 190); c.lineTo(150, 190); c.bezierCurveTo(190, 110, 205, -20, 150, -190); c.fill(); }
      c.fillStyle = shirt; c.beginPath(); c.moveTo(-250, 460); c.bezierCurveTo(-262, 180, -200, 112, -70, 92); c.lineTo(70, 92); c.bezierCurveTo(200, 112, 262, 180, 250, 460); c.fill();
      if (wave) { const a = -.5 + Math.sin(t * 9) * .22; c.save(); c.translate(215, 215); c.rotate(a * wave); c.strokeStyle = shirt; c.lineWidth = 92; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 60); c.lineTo(92, -110); c.stroke(); el(112, -178, 48, 54, skin); [-30, -8, 15, 37].forEach((q, i) => { c.strokeStyle = skin; c.lineWidth = 22; c.beginPath(); c.moveTo(112 + q * .8, -200); c.lineTo(112 + q * 1.35, -256 + Math.abs(i - 1.5) * 9); c.stroke(); }); c.restore(); }
      c.fillStyle = skin; c.fillRect(-46, -40, 92, 120); el(0, 82, 47, 34, skin); c.fillStyle = shade; c.fillRect(-46, -8, 92, 40);
      c.save(); c.rotate(look * .03 + Math.sin(t * 1.7) * .018);
      if (hair !== 'scarf') { el(-136, -118, 26, 36, skin); el(136, -118, 26, 36, skin); }
      c.fillStyle = skin; c.beginPath(); c.moveTo(-134, -170); c.bezierCurveTo(-142, -20, -72, 22, 0, 22); c.bezierCurveTo(72, 22, 142, -20, 134, -170); c.bezierCurveTo(130, -300, -130, -300, -134, -170); c.fill();
      el(-82, -58, 30, 18, 'rgba(255,90,90,.24)'); el(82, -58, 30, 18, 'rgba(255,90,90,.24)');
      const blink = (t * .37 + hash(X)) % 1 < .035 ? .1 : 1, big = mood === 'wow' ? 1.18 : 1, L = look * 9;
      for (const s of [-1, 1]) { el(s * 56, -120, 29 * big, 34 * big * blink, '#fff'); if (blink < 1) { el(s * 56, -118, 32, 12, skin); c.strokeStyle = '#2b1b17'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * 56 - 24, -120); c.quadraticCurveTo(s * 56, -104, s * 56 + 24, -120); c.stroke(); } else { el(s * 56 + L, -117, 17, 20, '#2b1b17'); el(s * 56 + L + 6, -125, 6, 6, '#fff'); }
        c.strokeStyle = hair === 'scarf' ? '#3a2521' : hairColor; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); const y = -182 - (mood === 'wow' ? 16 : 0), q = mood === 'sad' ? 16 : -4; c.moveTo(s * 30, y - (mood === 'sad' ? q : 0)); c.quadraticCurveTo(s * 58, y - 12, s * 86, y + (mood === 'sad' ? 8 : 4)); c.stroke(); }
      c.strokeStyle = shade; c.lineWidth = 9; c.beginPath(); c.moveTo(-3, -92); c.quadraticCurveTo(14, -74, -5, -68); c.stroke();
      const m = clamp(mouth); if (m <= .08 && mood === 'wow') el(0, -24, 19, 24, '#7a1f2b'); else if (m > .08) { el(0, -27, 32 - m * 5, 8 + 21 * m, '#7a1f2b'); c.save(); c.beginPath(); c.ellipse(0, -27, 32 - m * 5, 8 + 21 * m, 0, 0, TAU); c.clip(); c.fillStyle = '#fff'; c.fillRect(-24, -50 - 21 * m + 21, 48, 14); el(0, -4 + m * 10, 22, 13, '#f0717c'); c.restore(); }
      else { c.strokeStyle = '#8a3038'; c.lineWidth = 9; c.beginPath(); c.moveTo(-32, mood === 'sad' ? -18 : -33); c.quadraticCurveTo(0, mood === 'sad' ? -42 : -8, 32, mood === 'sad' ? -18 : -33); c.stroke(); }
      if (hair === 'scarf') { c.fillStyle = hairColor; c.beginPath(); c.ellipse(0, -128, 186, 208, 0, 0, TAU); c.ellipse(0, -108, 124, 134, 0, 0, TAU, true); c.fill('evenodd'); c.beginPath(); c.moveTo(-160, -30); c.quadraticCurveTo(0, 95, 160, -30); c.quadraticCurveTo(215, 130, 110, 190); c.lineTo(-110, 190); c.quadraticCurveTo(-215, 130, -160, -30); c.fill(); c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 9; c.beginPath(); c.moveTo(-120, 30); c.quadraticCurveTo(0, 110, 130, 60); c.stroke(); }
      else { c.fillStyle = hairColor; c.beginPath(); c.moveTo(-146, -128); c.bezierCurveTo(-176, -340, 176, -340, 146, -128); c.bezierCurveTo(132, -190, 112, -214, 62, -226); c.bezierCurveTo(10, -196, -66, -196, -106, -218); c.bezierCurveTo(-126, -196, -138, -170, -146, -128); c.fill(); }
      if (headphones) { c.strokeStyle = headphones; c.lineWidth = 24; c.beginPath(); c.arc(0, -146, 160, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); this.box(-154, -112, 48, 100, { r: 24, fill: headphones }); this.box(154, -112, 48, 100, { r: 24, fill: headphones }); }
      c.restore();
    }, scale);
  }
  /** Spoken line at the bottom of the safe area */
  caption(s, { y = this.H * .735, size = 60, fill = 'rgba(10,12,20,.82)', color = '#fff' } = {}) { if (s) { this.x.font = `900 ${size}px Film`; const w = Math.min(this.W - 180, this.x.measureText(s).width + size); this.box(this.W / 2, y, w, size * 1.7, { r: 30, fill }); this.text(s, this.W / 2, y + 2, size, { color, max: w - size * .7 }); } }
}

const D = .38; // seconds a transition lasts
export function draw(k, t) {
  const c = k.x, S = k.film.scenes, { W, H } = k; let i = 0; while (i + 1 < S.length && t >= S[i + 1].at) i++;
  k.t = t; k.boxes = []; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  const one = s => { k.u = t - s.at; c.save(); s.draw(k, k.u); c.restore(); }, s = S[i], p = i ? easeIO(seg(t, s.at, s.at + D)) : 1;
  if (p < 1) { one(S[i - 1]); k.boxes = []; }
  c.save(); const kind = s.in ?? 'up';
  if (p < 1) {
    if (kind === 'up') c.translate(0, (1 - p) * H);
    if (kind === 'side') c.translate((p - 1) * W, 0);
    if (kind === 'iris') { c.beginPath(); c.arc(W / 2, H * .45, p * Math.hypot(W, H), 0, TAU); c.clip(); }
    if (kind === 'slant') { const e = lerp(W + 160, -160, p); c.beginPath(); c.moveTo(e + 140, 0); c.lineTo(W + 400, 0); c.lineTo(W + 400, H); c.lineTo(e - 140, H); c.clip(); }
    if (kind === 'zoom') { c.globalAlpha = p; c.translate(W / 2, H / 2); c.scale(1.5 - .5 * p, 1.5 - .5 * p); c.translate(-W / 2, -H / 2); }
  }
  one(s); c.restore();
  const cap = k.film.captions?.find(q => t >= q[0] && t < q[1]); if (cap) k.caption(cap[2], k.film.captionStyle);
  k.moving = p < 1;
}
/** Texts that leave the area phone apps keep clear of their own buttons */
export function unsafe(k) {
  const tall = k.H > k.W * 1.5, a = tall ? [70, k.H * .11, k.W - 70, k.H * .80] : [50, 50, k.W - 50, k.H - 50];
  return k.boxes.filter(b => b[1] < a[0] - 1 || b[2] < a[1] || b[3] > a[2] + 1 || b[4] > a[3]).map(b => `"${b[0]}" x ${b[1] | 0}-${b[3] | 0} y ${b[2] | 0}-${b[4] | 0}`);
}
