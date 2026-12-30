// Offer ad: problem -> offer -> price drop -> how to order. Change BRAND and the words, then the times.
const BRAND = { name: 'متجرك', keyword: 'عرض', site: 'yourstore.com', main: '#6d4aff', hot: '#ff8a3d', dark: '#12101f', light: '#f6f1e7' };
const OLD = 500, NEW = 350;
export default {
  duration: 15, music: { bpm: 112, mood: 'bright' },
  // voice: 'voice.mp3', voiceAt: .3,
  sfx: [[.1, 'whoosh'], [.9, 'pop'], [1.7, 'buzz'], [3, 'whoosh'], [3.4, 'thump'], [3.5, 'sparkle', .7], [6.4, 'whoosh'], [7.9, 'thump'], [8, 'ding'], [11, 'whoosh'], [11.9, 'pop'], [12.6, 'ding', .7]],
  scenes: [
    { at: 0, draw(k) {
      k.bg(BRAND.light, '#e2d9c6');
      k.text('لسه بتدفع', 540, 480, 150, { color: BRAND.dark, scale: k.pop(0, .4) });
      k.text('السعر كامل؟', 540, 650, 138, { color: BRAND.main, scale: k.pop(.8) });
      k.person(540, 1200, 1.3, { mood: k.u > 1.7 ? 'wow' : 'sad', shirt: BRAND.hot }); k.floor(1700, BRAND.main);
    } },
    { at: 3, in: 'iris', draw(k) {
      k.bg(BRAND.main, '#8468ff'); k.burst(540, 760, .35, ['#fff', BRAND.hot, '#ffd84d']);
      k.at(540, 760, () => { k.box(0, 0, 780, 330, { r: 60, fill: BRAND.dark, shadow: '#0006' }); k.text('عرض الأسبوع', 0, 0, 120, { max: 660 }); }, k.pop(.3), -.05 + Math.sin(k.t * 3) * .02);
      ['توصيل سريع', 'دفع عند الاستلام', 'استبدال سهل'].forEach((s, i) => k.pill(s, 540, 1070 + i * 145, 62, { fill: '#fff', color: BRAND.dark, scale: k.pop(1 + i * .25) }));
    } },
    { at: 6.4, in: 'slant', draw(k) {
      k.bg(BRAND.dark, '#262240'); k.text('بدل', 540, 430, 90, { color: '#b9b4d6' });
      k.text(`${OLD} جنيه`, 540, 580, 140, { color: '#b9b4d6' }); k.strike(540, 580, 560, .8);
      const p = k.pop(1.4, .5); k.at(540, 950, () => { k.box(0, 0, 800, 400, { r: 70, fill: BRAND.hot, shadow: '#ff8a3d88' }); k.text(k.count(OLD, NEW, 1.5, .7), 0, -45, 250); k.text('جنيه بس', 0, 125, 80); }, p * (1 + .015 * Math.sin(k.t * 7)));
      k.burst(540, 950, 1.5, ['#fff', BRAND.main, '#ffd84d']);
    } },
    { at: 11, draw(k) {
      k.bg(BRAND.main, '#8468ff'); k.text(BRAND.name, 540, 400, 120, { scale: k.pop(.1) });
      k.text('ابعتلنا كلمة', 540, 660, 90, { scale: k.pop(.4) });
      k.pill(BRAND.keyword, 540, 860, 150, { fill: BRAND.hot, color: '#fff', scale: k.pop(.9) * (1 + .03 * Math.sin(k.t * 7)), shadow: '#0005' });
      k.text('ونبعتلك التفاصيل', 540, 1070, 76, { scale: k.pop(1.6) });
      k.text(BRAND.site, 540, 1250, 58, { color: '#ded6ff', alpha: k.move(2) });
    } },
  ],
};
