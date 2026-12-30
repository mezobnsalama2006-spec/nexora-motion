// Cartoon dialogue: a customer asks, the shop answers. One question, one clear price, one word to send.
const BRAND = { name: 'متجرك', keyword: 'تصميم', main: '#0f8f7e', hot: '#ffb545', dark: '#10231f', light: '#fdf3df' };
const customer = { hair: 'scarf', hairColor: '#e0607e', shirt: '#f0a13a' };
const seller = { hair: 'short', shirt: '#0f8f7e', headphones: '#ffb545' };
// [start, end, who, lines] in film seconds. With a real voice, take the times from `pauses`.
const TALK = [
  [.2, 2.6, 'c', ['محتاجة تصميم', 'لمحلي بكرة!']],
  [2.9, 5.2, 's', ['ولا يهمك،', 'بيخلص النهارده']],
  [5.5, 7.4, 'c', ['طب بكام؟']],
  [7.7, 10.6, 's', ['٢٥٠ جنيه', 'والتعديل علينا']],
];
export default {
  duration: 15, music: { bpm: 100, mood: 'calm' },
  sfx: [...TALK.map(l => [l[0], 'pop']), [8, 'ding'], [11, 'whoosh'], [11.8, 'pop'], [12.4, 'sparkle', .7]],
  scenes: [
    { at: 0, draw(k, u) {
      k.bg(BRAND.light, '#f0e0bd'); const line = TALK.findLast(l => u >= l[0]) ?? TALK[0], who = line[2];
      const focus = w => 1 + (who === w ? .06 : -.04);
      const mouth = w => who === w ? k.talk(line[0], line[1] - .2) : 0;
      k.person(300, 1130, 1.02 * focus('c'), { ...customer, look: 1, mood: u < 2.7 ? 'sad' : u < 7.7 ? 'happy' : 'wow', mouth: mouth('c') });
      k.person(790, 1130, 1.02 * focus('s'), { ...seller, look: -1, mouth: mouth('s'), wave: u > 2.9 && u < 4.5 ? 1 : 0 });
      k.floor(1490, BRAND.main);
      k.bubble(line[3], who === 'c' ? 420 : 660, 560, { size: 84, side: who === 'c' ? 'left' : 'right', fill: who === 'c' ? '#fff' : BRAND.main, color: who === 'c' ? BRAND.dark : '#fff', scale: k.pop(line[0], .35) });
    } },
    { at: 11, in: 'iris', draw(k) {
      k.bg(BRAND.main, '#23a392'); k.text(BRAND.name, 540, 360, 110, { scale: k.pop(.1) });
      k.text('ابعت كلمة', 540, 560, 96, { scale: k.pop(.4) });
      k.pill(BRAND.keyword, 540, 750, 150, { fill: BRAND.hot, color: BRAND.dark, scale: k.pop(.8) * (1 + .03 * Math.sin(k.t * 7)), shadow: '#0004' });
      k.person(540, 1330, 1.05, { ...seller, shirt: BRAND.light, wave: 1 }); k.floor(1700, BRAND.dark);
    } },
  ],
};
