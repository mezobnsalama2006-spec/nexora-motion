// 3D person: a cartoon person talks, runs and travels. Everything 3D is made in load() and painted with k.stage(S).
let S, me, N, blink = t => (t * .4 + .5) % 1 < .035 ? 1 : 0;
const INK = '#12121a', LIME = '#c8f31d';
const stand = (t, o) => N.pose({ blink: blink(t), chest: [.012 * Math.sin(t * 2.6), 0, 0], head: [.02 * Math.sin(t * 1.9), .06 * Math.sin(t * 1.3), 0], ...o });
const title = (k, s, at = 0, o = {}) => k.pill(s, 540, 380, 110, { fill: LIME, color: INK, scale: at < 0 ? 1 : k.pop(at), rot: -.03, ...o });

export default {
  duration: 11, music: { bpm: 112, mood: 'bright' },
  sfx: [[0, 'boom', .7], [2.4, 'whoosh'], ...[0, 1, 2, 3, 4, 5].map(i => [2.75 + i * .21, 'step']), [4.9, 'whoosh'], [6.4, 'whoosh'], [8, 'whoosh'], [8.5, 'pop'], [9.2, 'ding']],
  async load() {
    N = await import('nexora-3d'); S = N.studio(1080, 1920); S.prepare('giza', 'japan');
    me = S.person({ hair: 'curly', topColor: 0x0f9d8a, skinColor: 0xd79b72, hairColor: 0x21120c });
  },
  scenes: [
    { at: 0, draw(k, u) { S.go('studio', k.t, { floorColor: 0xd98200 }); me.pose(stand(u, { mouth: [k.talk(0, 2.2) * .7, .6, 1, .35], wide: .4, brow: [.6, 0], handR: [-.42, 1.62, .2, -1, -.6, -.2], hsR: 'open' })); S.look([.2 * Math.sin(u), 1.5, 3.1], [0, 1.62, 0]); k.stage(S); title(k, 'عندك فكرة؟', -1, { fill: INK, color: '#fff' }); } },
    { at: 2.4, in: 'slant', draw(k, u) { S.go('studio', k.t, { floorColor: 0x007a70 }); me.pose(N.pose({ ...N.run(u * 2.4), yaw: .5, mouth: [.4, .8, 1], wide: .4 })); S.look([.2, 1.05, 4.6], [0, 1.15, 0]); k.stage(S); title(k, 'خليها تجري', .3); } },
    { at: 4.9, in: 'side', draw(k, u) { S.go('giza', k.t); me.pose(stand(u, { handL: [.5, 1.7 + .04 * Math.sin(u * 14), .06, 1, 0, -.3], hsL: 'open', mouth: [.3, .9, 1] })); S.look([.5 - u * .3, 1, 4.2], [0, 1.5, 0], 38); k.stage(S); title(k, 'في أي مكان', .2); } },
    { at: 6.4, in: 'zoom', draw(k, u) { const j = .2 * Math.abs(Math.sin(u * 8)); S.go('japan', k.t); me.pose(N.pose({ pos: [0, j, 0], handL: [.48, 1.76, .06, 1, 0, -.3], handR: [-.48, 1.76, .06, -1, 0, -.3], hsL: 'open', hsR: 'open', mouth: [.8, 1, 1], wide: .5, brow: [.9, 0] })); S.look([.4, 1, 4.2], [0, 1.5, 0], 38); k.stage(S); title(k, 'في أي عالم', .1); } },
    { at: 8, in: 'iris', draw(k, u) { S.go('studio', k.t, { floorColor: 0x2b1a86 }); me.pose(stand(u, { mouth: [k.talk(.3, 1.6) * .6, .6, 1, .5], handL: [.34, .98, .42, 1, -.2, -.5], hsL: 'point', look: [0, -.3] })); S.look([0, 1.5, 3.1], [0, 1.62, 0]); k.stage(S); title(k, 'اسم مشروعك', .3); k.pill('ابعت كلمة «موشن»', 540, 1330, 78, { fill: '#fff', color: INK, scale: k.pop(1.1) }); } },
  ],
};
