// The film on the README, made with the kit itself.
const C = { ink: '#14121f', cream: '#f5efe3', violet: '#6b4dff', orange: '#ff7a3c', yellow: '#ffd24a' };
const code = ["k.text('عرض النهارده')", 'k.person(540, 1130)', "sfx: [[1, 'pop']]", 'render film'];
export default {
  duration: 16.5, music: { bpm: 114, mood: 'bright' },
  sfx: [[.05, 'whoosh'], [.55, 'thump', .8], [1.3, 'pop'], [2.8, 'whoosh'], [3.2, 'type'], [4.1, 'type'], [5, 'type'], [6, 'click'], [6.4, 'riser', .5], [7.2, 'thump'], [7.3, 'sparkle'], [8, 'pop'], [8.4, 'pop'], [8.8, 'pop'], [10, 'whoosh'], [10.5, 'pop'], [13, 'whoosh'], [13.4, 'thump'], [13.6, 'ding']],
  scenes: [
    { at: 0, draw(k) {
      k.bg(C.cream, '#ddd2bd'); k.text('عايز فيديو', 540, 500, 170, { color: C.ink, scale: k.pop(0, .35) });
      k.text('موشن؟', 540, 700, 210, { color: C.violet, scale: k.pop(.45), rot: -.04 });
      k.person(540, 1230, 1.3, { hair: 'long', shirt: C.orange, mood: 'wow', look: Math.sin(k.t * 3) }); k.floor(1700, C.violet);
    } },
    { at: 2.8, in: 'slant', draw(k) {
      k.bg(C.ink, '#25213a'); k.text('اكتبه بالكلام', 540, 400, 124, { scale: k.pop(.15) }); k.text('والكود يرسمه', 540, 545, 90, { color: C.yellow, scale: k.pop(.5) });
      k.at(540, 980, () => { k.box(0, 0, 860, 600, { r: 44, fill: '#1e1b30', stroke: '#4a4470' }); ['#ff5f57', '#febc2e', '#28c840'].forEach((f, i) => k.box(-370 + i * 44, -248, 24, 24, { fill: f, r: 12 }));
        code.forEach((s, i) => k.text(k.typed(s, .4 + i * .85, .7), -375, -140 + i * 110, 56, { align: 'left', dir: 'ltr', weight: 700, max: 750, color: ['#ffb08a', '#b6a6ff', '#8fe3c0', C.yellow][i] })); }, k.pop(.1));
    } },
    { at: 7, in: 'iris', draw(k) {
      k.bg(C.violet, '#8069ff'); k.burst(540, 700, .2, ['#fff', C.orange, C.yellow], 30, 640); k.text('يطلع كده', 540, 400, 150, { scale: k.pop(.2) });
      [['حركة', C.orange, '#fff'], ['شخصيات', C.yellow, C.ink], ['صوت ومزيكا', '#fff', C.violet]].forEach(([s, f, c], i) => k.pill(s, 540 + (i - 1) * 40, 680 + i * 230, 112, { fill: f, color: c, scale: k.pop(1 + i * .4), rot: (i - 1) * .04, shadow: '#0004' }));
    } },
    { at: 10, in: 'side', draw(k, u) {
      k.bg(C.cream, '#ddd2bd'); k.person(300, 1150, 1, { hair: 'scarf', hairColor: '#2f9c8a', shirt: C.yellow, look: 1, mouth: k.talk(.4, 1.3) }); k.person(790, 1150, 1, { headphones: C.orange, shirt: C.violet, look: -1, mouth: k.talk(1.6, 2.6), wave: u > 1.5 ? 1 : 0 });
      k.floor(1520, C.orange);
      if (u < 1.5) k.bubble(['وبالعربي؟'], 420, 600, { size: 110, scale: k.pop(.4, .3) }); else k.bubble(['بالعربي الأول'], 640, 600, { size: 96, side: 'right', fill: C.violet, color: '#fff', scale: k.pop(1.5, .3) });
    } },
    { at: 13, draw(k) {
      k.bg(C.orange, '#ff9462'); k.burst(540, 740, .4, ['#fff', C.violet, C.ink], 28, 660);
      k.at(540, 740, () => { k.box(0, 0, 880, 380, { r: 70, fill: C.ink, shadow: '#0006' }); k.text('Nexora', 0, -80, 170); k.text('Motion', 0, 90, 170, { color: C.yellow }); }, k.pop(.35), Math.sin(k.t * 2.5) * .02);
      k.text('مفتوح ومجاني', 540, 1110, 104, { color: C.ink, scale: k.pop(1) }); k.pill('MIT', 540, 1290, 66, { fill: '#fff', color: C.ink, scale: k.pop(1.4) });
    } },
  ],
};
