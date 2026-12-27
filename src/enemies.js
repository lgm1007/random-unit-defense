// 적 50종과 보스 5종. 모두 사람이거나 사람이 만든 것이다. 라운드 순서대로 늘어놓는다.
// 그림은 100×100 좌표에 코드로 그린다. color 는 쓰러질 때의 먼지 색이다.
import { INK, P, C, E, R, eyes, mirror, spin } from './pen.js';

const STEEL = '#b4bfce';
const IRON = '#6f7b8e';
const WOOD = '#8a5c34';
const GOLD = '#f0c04a';
const SKIN = '#f1c9a5';
const CLOTH = '#f6f1e2';

// 테두리가 있는 막대
function stick(c, x0, y0, x1, y1, color = WOOD, w = 2.6) {
  const d = `M${x0} ${y0} L${x1} ${y1}`;
  P(c, d, null, INK, w + 2.6);
  P(c, d, null, color, w);
}
function wheel(c, x, y, r, color = '#6b4a2c') {
  C(c, x, y, r, color, INK, 2.2);
  spin(c, x, y, 4, () => P(c, `M${x} ${y - r + 1.5} L${x} ${y + r - 1.5}`, null, '#3d2819', 1.4));
  C(c, x, y, r * 0.3, STEEL, INK, 1.4);
}

// ───── 손에 든 것. 손이 (0, 0), 몸 바깥쪽이 +x, 위가 -y 다.
const ITEMS = {
  pole(c) {
    stick(c, 0, 22, 0, -46);
  },
  pitchfork(c) {
    stick(c, 0, 22, 0, -48);
    const d = 'M-7 -58 L-7 -48 L7 -48 L7 -58 M0 -48 L0 -60';
    P(c, d, null, INK, 4.4);
    P(c, d, null, STEEL, 2);
  },
  spear(c) {
    stick(c, 0, 22, 0, -48);
    P(c, 'M-4.5 -46 L0 -62 L4.5 -46Z', STEEL, INK, 1.8);
  },
  halberd(c) {
    stick(c, 0, 22, 0, -50);
    P(c, 'M0 -54 C13 -58 15 -40 0 -40Z', STEEL, INK, 1.8);
    P(c, 'M-3.5 -50 L0 -62 L3.5 -50Z', STEEL, INK, 1.6);
  },
  banner(c, o) {
    stick(c, 0, 22, 0, -56);
    P(c, 'M2 -57 L22 -53 L17 -46 L22 -39 L2 -36Z', o.flag ?? '#c0392b', INK, 1.8);
    C(c, 0, -58, 2.4, GOLD, INK, 1.2);
  },
  staff(c, o) {
    stick(c, 0, 22, 0, -42);
    C(c, 0, -49, 6.5, o.orb ?? '#7fd8ff', INK, 1.8);
    C(c, -2, -51, 2, 'rgba(255,255,255,0.8)');
  },
  crozier(c) {
    stick(c, 0, 22, 0, -42, GOLD);
    const d = 'M0 -42 C0 -60 17 -58 14 -46 C12.5 -40 6 -42 7 -47';
    P(c, d, null, INK, 5.2);
    P(c, d, null, GOLD, 2.6);
  },
  sword(c, o) {
    c.rotate(0.28);
    P(c, 'M-2.6 -5 L-2.6 -34 L0 -40 L2.6 -34 L2.6 -5Z', o.blade ?? '#dfe6ee', INK, 1.6);
    stick(c, -7, -5, 7, -5, GOLD, 2.4);
  },
  greatsword(c, o) {
    c.rotate(0.2);
    P(c, 'M-4 -6 L-4 -46 L0 -54 L4 -46 L4 -6Z', o.blade ?? '#dfe6ee', INK, 1.8);
    P(c, 'M0 -8 L0 -44', null, 'rgba(255,255,255,0.7)', 1.4);
    stick(c, -10, -6, 10, -6, GOLD, 2.8);
  },
  dagger(c) {
    c.rotate(0.5);
    P(c, 'M-2.4 -4 L0 -21 L2.4 -4Z', '#dfe6ee', INK, 1.4);
    stick(c, -5, -4, 5, -4, IRON, 1.8);
  },
  axe(c) {
    c.rotate(0.25);
    stick(c, 0, 8, 0, -30);
    P(c, 'M0 -33 C13 -37 15 -18 0 -17Z', STEEL, INK, 1.8);
  },
  greataxe(c) {
    stick(c, 0, 22, 0, -46);
    P(c, 'M0 -50 C15 -56 17 -30 0 -33Z', STEEL, INK, 1.8);
    P(c, 'M0 -50 C-15 -56 -17 -30 0 -33Z', STEEL, INK, 1.8);
  },
  pickaxe(c) {
    c.rotate(0.25);
    stick(c, 0, 8, 0, -30);
    const d = 'M-14 -24 Q0 -40 14 -24';
    P(c, d, null, INK, 6);
    P(c, d, null, STEEL, 3.2);
  },
  club(c) {
    c.rotate(0.3);
    P(c, 'M-2 6 L-4.5 -24 C-5 -34 7 -34 6 -24 L2 6Z', WOOD, INK, 1.8);
  },
  mace(c) {
    c.rotate(0.25);
    stick(c, 0, 8, 0, -24);
    P(c, 'M0 -41 L0 -37 M-10 -30 L-7 -30 M10 -30 L7 -30', null, INK, 3);
    C(c, 0, -30, 7, IRON, INK, 1.8);
  },
  bow(c) {
    const d = 'M-2 -26 Q16 0 -2 26';
    P(c, d, null, INK, 5.4);
    P(c, d, null, WOOD, 2.8);
    P(c, 'M-2 -26 L-2 26', null, CLOTH, 1.2);
  },
  crossbow(c) {
    stick(c, -6, 0, 14, 0, WOOD, 3.2);
    const d = 'M11 -12 Q20 0 11 12';
    P(c, d, null, INK, 5);
    P(c, d, null, STEEL, 2.6);
    P(c, 'M11 -12 L11 12', null, CLOTH, 1);
  },
  musket(c) {
    c.rotate(0.4);
    stick(c, 0, 12, 0, -20, '#5a3d2a', 3.6);
    stick(c, 0, -18, 0, -46, IRON, 2);
  },
  flask(c, o) {
    R(c, -2.4, -22, 4.8, 9, 1, '#dfe6ee', INK, 1.4);
    C(c, 0, -8, 7.5, o.orb ?? '#7be0c0', INK, 1.8);
    C(c, -2.4, -10, 2, 'rgba(255,255,255,0.7)');
  },
  wrench(c) {
    c.rotate(0.3);
    stick(c, 0, 8, 0, -24, STEEL, 3);
    const d = 'M-6 -34 L-6 -26 C-6 -22 6 -22 6 -26 L6 -34';
    P(c, d, null, INK, 5.6);
    P(c, d, null, STEEL, 3);
  },
  drumstick(c) {
    stick(c, 0, 0, -10, -13, WOOD, 1.8);
  },
  // 여기부터는 손 앞에 그린다
  shield(c, o) {
    P(c, 'M-11 -14 L11 -14 L11 2 C11 12 0 19 0 19 C0 19 -11 12 -11 2Z', o.shield ?? '#b5442e', INK, 2);
    P(c, 'M0 -12 L0 15 M-9 -3 L9 -3', null, o.emblem ?? GOLD, 2.2);
  },
  round(c, o) {
    C(c, 0, 0, 12.5, o.shield ?? WOOD, INK, 2);
    C(c, 0, 0, 4, STEEL, INK, 1.4);
  },
  book(c, o) {
    R(c, -7, -12, 14, 17, 2, o.book ?? '#7b4fb0', INK, 1.8);
    P(c, 'M-3 -7 L3 -7 M-3 -3 L3 -3', null, GOLD, 1.4);
  },
  orb(c, o) {
    C(c, 0, -8, 8.5, o.orb ?? '#b9e6ff', INK, 1.8);
    C(c, -3, -11, 2.4, 'rgba(255,255,255,0.85)');
  },
};
const FRONT = new Set(['shield', 'round', 'book', 'orb']);

function held(c, name, x, side, front, o) {
  if (!name || FRONT.has(name) !== front) return;
  c.save();
  c.translate(x, 66);
  c.scale(side, 1);
  ITEMS[name](c, o);
  c.restore();
}

// ───── 머리에 쓴 것. 머리는 (50, 30) 에 반지름 14 로 놓인다.
const HATS = {
  bald() {},
  hair(c, o) {
    P(c, 'M36.5 30 C33 12 67 12 63.5 30 C58 21 42 21 36.5 30Z', o.hair ?? '#5a3a22', INK, 2);
  },
  band(c, o) {
    HATS.hair(c, o);
    P(c, 'M36.5 24 L63.5 24', null, o.hatColor ?? '#c0392b', 3);
  },
  straw(c) {
    P(c, 'M39 20 C39 6 61 6 61 20Z', '#e8c46a', INK, 2);
    E(c, 50, 20, 25, 5.5, '#e8c46a', INK, 2);
    P(c, 'M39.5 17 L60.5 17', null, '#b5442e', 2.4);
  },
  cap(c, o) {
    P(c, 'M36 25 C35 8 65 8 64 25Z', o.hatColor ?? '#b5442e', INK, 2);
    R(c, 34.5, 21.5, 31, 5.5, 2.5, o.band ?? CLOTH, INK, 1.6);
  },
  miner(c) {
    P(c, 'M35.5 24 C34 7 66 7 64.5 24Z', '#e0b040', INK, 2);
    R(c, 33, 21, 34, 4.6, 2, '#c4962e', INK, 1.6);
    C(c, 50, 14.5, 4, '#fff7b0', INK, 1.6);
  },
  feather(c, o) {
    P(c, 'M33 25 C38 8 60 6 66 20 L73 25Z', o.hatColor ?? '#4f8a4a', INK, 2);
    P(c, 'M57 13 C60 1 72 -2 76 3 C71 7 65 10 61 16Z', o.plume ?? '#e0503f', INK, 1.6);
  },
  hood(c, o) {
    P(c, 'M33 44 C27 16 40 7 50 7 C60 7 73 16 67 44 C66 28 59 21 50 21 C41 21 34 28 33 44Z', o.hatColor ?? '#3f6b4a', INK, 2);
    if (o.mask) P(c, 'M37 34 L63 34 L61.5 41 C56 45.5 44 45.5 38.5 41Z', o.mask, INK, 1.8);
  },
  kettle(c, o) {
    P(c, 'M38 21 C38 6 62 6 62 21Z', o.hatColor ?? STEEL, INK, 2);
    E(c, 50, 21, 21, 4.6, o.hatColor ?? STEEL, INK, 2);
  },
  helm(c, o) {
    if (o.plume) P(c, 'M50 11 C52 -3 70 -3 76 9 C68 5 58 8 54 16Z', o.plume, INK, 1.8);
    P(c, 'M35 35 C32 8 68 8 65 35 L60 35 L60 24 L52 24 L52 36 L48 36 L48 24 L40 24 L40 35Z', o.hatColor ?? STEEL, INK, 2);
  },
  full(c, o) {
    if (o.plume) P(c, 'M50 11 C52 -4 70 -4 76 8 C68 4 58 8 54 16Z', o.plume, INK, 1.8);
    P(c, 'M35 45 L35 28 C35 8 65 8 65 28 L65 45 C58 48 42 48 35 45Z', o.hatColor ?? STEEL, INK, 2.2);
    P(c, 'M39 29 L61 29', null, INK, 3.8);
    P(c, 'M46 35 L46 42 M50 35 L50 43 M54 35 L54 42', null, INK, 1.4);
    if (o.eyeGlow) {
      C(c, 44.5, 29, 1.5, o.eyeGlow);
      C(c, 55.5, 29, 1.5, o.eyeGlow);
    }
  },
  crest(c, o) {
    P(c, 'M34 18 C30 -6 70 -6 66 18 C60 8 40 8 34 18Z', o.plume ?? '#c0392b', INK, 2);
    HATS.full(c, { hatColor: o.hatColor ?? '#c98a3a' });
  },
  wizard(c, o) {
    const color = o.hatColor ?? '#3f4fb0';
    P(c, 'M33 22 L52 -7 L60 7 L67 22Z', color, INK, 2);
    E(c, 50, 22, 24, 5, color, INK, 2);
    P(c, 'M38 19 L62 19', null, o.band ?? GOLD, 2.4);
  },
  crown(c, o) {
    HATS.hair(c, o);
    P(c, 'M36.5 21 L35 6 L43 13 L50 2 L57 13 L65 6 L63.5 21Z', GOLD, INK, 2);
    C(c, 50, 15, 2.4, '#e0503f', INK, 1);
  },
  mitre(c, o) {
    P(c, 'M37.5 21 C37 8 45 1 50 -6 C55 1 63 8 62.5 21Z', o.hatColor ?? CLOTH, INK, 2);
    P(c, 'M50 -1 L50 20 M43 11 L57 11', null, GOLD, 2.2);
  },
  goggles(c, o) {
    P(c, 'M35 28 C28 14 36 4 42 10 C44 2 56 2 58 10 C64 4 72 14 65 28 C60 20 40 20 35 28Z', o.hair ?? '#d9d4c7', INK, 2);
    P(c, 'M36 22 L64 22', null, '#3a2a1c', 3);
    C(c, 44, 22, 4.6, '#9fe3f0', INK, 1.8);
    C(c, 56, 22, 4.6, '#9fe3f0', INK, 1.8);
  },
  horned(c, o) {
    mirror(c, () => P(c, 'M38 18 C28 18 22 10 24 0 C29 8 35 10 42 11Z', CLOTH, INK, 2));
    P(c, 'M36 24 C35 7 65 7 64 24Z', o.hatColor ?? IRON, INK, 2);
    P(c, 'M50 9 L50 24', null, INK, 1.6);
  },
  tricorn(c, o) {
    P(c, 'M26 22 C36 4 64 4 74 22 C62 15 38 15 26 22Z', o.hatColor ?? '#2c2f3d', INK, 2);
    P(c, 'M31 19.5 C40 12 60 12 69 19.5', null, GOLD, 1.8);
  },
  bicorne(c, o) {
    P(c, 'M24 24 C28 2 72 2 76 24 C62 15 38 15 24 24Z', o.hatColor ?? '#22304f', INK, 2);
    P(c, 'M29 20.5 C40 11 60 11 71 20.5', null, GOLD, 2);
    C(c, 50, 9, 3.4, '#e0503f', INK, 1.4);
  },
  turban(c, o) {
    P(c, 'M35 26 C30 5 70 5 65 26 C58 20 42 20 35 26Z', o.hatColor ?? '#7b4fb0', INK, 2);
    P(c, 'M38 18 C46 12 56 12 63 16 M36 23 C46 16 58 16 64 22', null, 'rgba(255,255,255,0.4)', 1.6);
    C(c, 50, 13, 3, '#5fe0d0', INK, 1.2);
  },
  bandana(c, o) {
    const color = o.hatColor ?? '#c0392b';
    P(c, 'M64 22 L75 20 L71 27 L77 31 L66 28Z', color, INK, 1.6);
    P(c, 'M36 25 C36 9 64 9 64 25 C56 20 44 20 36 25Z', color, INK, 2);
    if (o.patch) {
      P(c, 'M38 24 L60 32', null, INK, 1.6);
      C(c, 55.5, 30, 3.8, INK);
    }
  },
  tonsure(c, o) {
    mirror(c, () => P(c, 'M36.5 33 C33 25 36 18 42 17 C39.5 22 39.5 28 40.5 32Z', o.hair ?? '#6b4426', INK, 1.8));
  },
  bearskin(c) {
    R(c, 37, -5, 26, 29, 11, '#1d1f2a', INK, 2);
    P(c, 'M38.5 22 L61.5 22', null, GOLD, 2.2);
  },
};

// ───── 사람 하나. 옷과 쓴 것, 든 것만 바꿔 여러 사람을 만든다.
// o: skin, top(윗옷), legs, boots, robe(긴 옷), trim, belt, sash, armor(가슴 갑옷), epaulet, cape, drum,
//    hat(HATS 의 이름), hatColor, plume, hair, beard, longBeard, mask, noFace, hold(오른손), off(왼손)
function person(c, o) {
  const skin = o.skin ?? SKIN;
  const top = o.top ?? '#7a8aa0';
  c.save();
  // 높은 모자와 긴 무기가 그림 밖으로 나가지 않도록 발밑을 기준으로 조금 줄인다.
  c.translate(50, 88);
  c.scale(0.92, 0.92);
  c.translate(-50, -88);
  if (o.cape) P(c, 'M35 46 L25 86 L75 86 L65 46Z', o.cape, INK);
  held(c, o.hold, 74, 1, false, o);
  held(c, o.off, 26, -1, false, o);
  if (o.robe) {
    P(c, 'M35 47 C35 42 65 42 65 47 L71 88 L29 88Z', top, INK);
    if (o.trim) P(c, 'M50 45 L50 87', null, o.trim, 3.2);
  } else {
    for (const x of [39.5, 51.5]) {
      R(c, x, 68, 9, 18, 2.5, o.legs ?? '#4a4f63', INK, 2);
      R(c, x - 1.5, 83, 12, 5.5, 2, o.boots ?? '#3a2a1c', INK, 1.8);
    }
    P(c, 'M35 48 C35 43 65 43 65 48 L63 72 L37 72Z', top, INK);
  }
  if (o.sash) P(c, 'M38 48 L62 66', null, o.sash, 4.4);
  if (o.armor) P(c, 'M39 47 L61 47 L59.5 63 C54 67.5 46 67.5 40.5 63Z', o.armor, INK, 2);
  if (o.belt) R(c, 36.5, 64, 27, 4.4, 1.2, o.belt, INK, 1.4);
  if (o.medals) for (const x of [43, 48]) C(c, x, 54, 2.2, GOLD, INK, 1);
  if (o.drum) {
    R(c, 37, 56, 26, 16, 3, '#c0392b', INK, 2);
    E(c, 50, 56, 13, 4, CLOTH, INK, 1.8);
    P(c, 'M39 60 L44 70 L50 60 L56 70 L61 60', null, GOLD, 1.4);
  }
  for (const [x0, x1] of [[36, 26], [64, 74]]) {
    P(c, `M${x0} 50 L${x1} 64`, null, INK, 9);
    P(c, `M${x0} 50 L${x1} 64`, null, o.sleeve ?? top, 5);
    C(c, x1, 66, 3.8, o.glove ?? skin, INK, 1.6);
  }
  if (o.armor || o.epaulet) for (const x of [35.5, 64.5]) C(c, x, 49, 5, o.epaulet ?? o.armor, INK, 1.8);
  held(c, o.hold, 74, 1, true, o);
  held(c, o.off, 26, -1, true, o);
  C(c, 50, 30, 14, skin, INK);
  if (o.beard) {
    P(c, o.longBeard
      ? 'M37 32 C36 50 44 62 50 64 C56 62 64 50 63 32 C58 38 42 38 37 32Z'
      : 'M37.5 33 C38 47 62 47 62.5 33 C57 39 43 39 37.5 33Z', o.beard, INK, 2);
  }
  if (!o.noFace) {
    eyes(c, 44.5, 55.5, 30, 2.3, o.eye ?? INK);
    if (!o.beard && !o.mask) P(c, 'M47 37 Q50 39 53 37', null, INK, 1.6);
  }
  HATS[o.hat ?? 'hair'](c, o);
  c.restore();
}
const human = (o) => (c) => person(c, o);

// ───── 사람이 만든 것
const MADE = {
  scarecrow(c) {
    stick(c, 50, 90, 50, 44, WOOD, 3.4);
    stick(c, 16, 52, 84, 52, WOOD, 3.4);
    mirror(c, () => P(c, 'M16 52 L8 46 M16 52 L7 52 M16 52 L8 58', null, '#e8c46a', 2.2));
    P(c, 'M33 47 L67 47 L71 76 L61 71 L50 78 L39 71 L29 76Z', '#b5673c', INK);
    R(c, 53, 56, 8, 8, 1, '#e8c46a', INK, 1.4);
    P(c, 'M40 58 L46 58 M43 55 L43 61', null, CLOTH, 1.6);
    C(c, 50, 31, 14, '#e6d3a3', INK);
    P(c, 'M42.5 27 L47 31.5 M47 27 L42.5 31.5 M53 27 L57.5 31.5 M57.5 27 L53 31.5', null, INK, 1.8);
    P(c, 'M43 38 L57 38 M46 36.4 L46 39.6 M50 36.4 L50 39.6 M54 36.4 L54 39.6', null, INK, 1.4);
    P(c, 'M39 21 C39 7 61 7 61 21Z', '#e8c46a', INK, 2);
    E(c, 50, 21, 25, 5.5, '#e8c46a', INK, 2);
  },
  cart(c) {
    stick(c, 72, 56, 92, 44, WOOD, 3);
    R(c, 22, 26, 22, 20, 2, '#c99a5a', INK, 2);
    P(c, 'M22 26 L44 46 M44 26 L22 46', null, '#8a6238', 1.6);
    R(c, 46, 18, 24, 28, 2, '#b9813f', INK, 2);
    P(c, 'M46 28 L70 28 M46 37 L70 37', null, '#7a5230', 1.6);
    R(c, 14, 46, 62, 24, 3, '#a8743f', INK);
    P(c, 'M14 54 L76 54 M14 62 L76 62', null, '#7a5230', 1.6);
    wheel(c, 30, 78, 11);
    wheel(c, 62, 78, 11);
  },
  puppet(c) {
    stick(c, 28, 8, 72, 8, WOOD, 3);
    P(c, 'M32 9 L27 62 M50 9 L50 18 M68 9 L73 62', null, CLOTH, 1.2);
    for (const x of [40, 52]) R(c, x, 68, 8, 20, 3, '#d9a868', INK, 2);
    R(c, 37, 45, 26, 26, 6, '#c0392b', INK);
    P(c, 'M50 47 L50 69', null, GOLD, 2);
    for (const [x0, x1] of [[37, 27], [63, 73]]) {
      stick(c, x0, 50, x1, 62, '#d9a868', 4);
      C(c, x1, 63, 3.6, '#e8c088', INK, 1.6);
    }
    C(c, 50, 31, 13.5, '#e8c088', INK);
    P(c, 'M37 29 C36 14 64 14 63 29 C56 22 44 22 37 29Z', '#6b4426', INK, 2);
    C(c, 44.5, 31, 2.4, INK);
    C(c, 55.5, 31, 2.4, INK);
    C(c, 41, 36, 2.6, '#f08a7a');
    C(c, 59, 36, 2.6, '#f08a7a');
    P(c, 'M46 38 Q50 41 54 38', null, INK, 1.6);
  },
  powder(c) {
    R(c, 18, 66, 64, 8, 2, WOOD, INK);
    P(c, 'M50 24 C50 15 59 16 61 9', null, CLOTH, 2.2);
    spin(c, 62, 8, 4, () => P(c, 'M62 1 L63.6 6.4 L62 8 L60.4 6.4Z', '#ffd45a'));
    C(c, 62, 8, 2.6, '#ff8a3a');
    P(c, 'M32 66 C25 52 25 38 32 24 L68 24 C75 38 75 52 68 66Z', '#a8743f', INK);
    P(c, 'M40 25 L38 65 M50 24 L50 66 M60 25 L62 65', null, '#7a5230', 1.4);
    P(c, 'M28.5 36 L71.5 36 M28.5 54 L71.5 54', null, INK, 5.4);
    P(c, 'M28.5 36 L71.5 36 M28.5 54 L71.5 54', null, IRON, 3);
    wheel(c, 32, 80, 9);
    wheel(c, 68, 80, 9);
  },
  windup(c) {
    stick(c, 68, 56, 82, 56, GOLD, 2.6);
    C(c, 86, 51, 4.4, null, INK, 4.6);
    C(c, 86, 61, 4.4, null, INK, 4.6);
    C(c, 86, 51, 4.4, null, GOLD, 2.2);
    C(c, 86, 61, 4.4, null, GOLD, 2.2);
    for (const x of [35, 53]) R(c, x, 81, 12, 8, 3, IRON, INK, 2);
    R(c, 30, 44, 40, 40, 12, '#d94f4f', INK);
    P(c, 'M30 60 L70 60', null, GOLD, 2.4);
    C(c, 50, 52, 2.4, GOLD, INK, 1);
    C(c, 50, 70, 2.4, GOLD, INK, 1);
    R(c, 41, 6, 18, 12, 2, '#2c2f3d', INK, 2);
    R(c, 37, 15, 26, 4.4, 2, '#2c2f3d', INK, 1.8);
    C(c, 50, 31, 14, '#f3e6cf', INK);
    C(c, 44, 30, 3.4, INK);
    C(c, 56, 30, 3.4, INK);
    C(c, 43, 29, 1.1, '#ffffff');
    C(c, 55, 29, 1.1, '#ffffff');
    C(c, 40, 36.5, 2.6, '#f08a7a');
    C(c, 60, 36.5, 2.6, '#f08a7a');
    P(c, 'M46.5 38 L53.5 38', null, INK, 1.8);
  },
  cannon(c) {
    stick(c, 38, 72, 12, 86, WOOD, 4);
    P(c, 'M32 58 L76 32', null, INK, 23);
    P(c, 'M32 58 L76 32', null, '#4a5568', 18);
    P(c, 'M70 35.5 L79 30.2', null, IRON, 21);
    P(c, 'M33 57.4 L40 53.2', null, IRON, 21);
    P(c, 'M44 44 L66 31', null, 'rgba(255,255,255,0.25)', 3);
    C(c, 81, 29, 5.5, '#14161d');
    C(c, 44, 72, 16, '#6b4a2c', INK, 2.4);
    spin(c, 44, 72, 4, () => P(c, 'M44 58 L44 86', null, '#3d2819', 1.8));
    C(c, 44, 72, 4.6, STEEL, INK, 1.6);
  },
  statue(c) {
    R(c, 26, 78, 48, 11, 2, '#8e97a3', INK);
    R(c, 32, 72, 36, 8, 2, '#a4adb8', INK, 2);
    P(c, 'M36 46 C36 40 64 40 64 46 L62 73 L38 73Z', '#a4adb8', INK);
    for (const [x0, x1] of [[37, 43], [63, 57]]) {
      P(c, `M${x0} 48 L${x1} 60`, null, INK, 8.6);
      P(c, `M${x0} 48 L${x1} 60`, null, '#b6bec8', 4.8);
    }
    P(c, 'M47.5 60 L47.5 80 L50 84 L52.5 80 L52.5 60Z', '#c6cdd6', INK, 1.6);
    stick(c, 43, 60, 57, 60, '#8e97a3', 2.4);
    P(c, 'M36 44 L36 28 C36 10 64 10 64 28 L64 44 C58 47 42 47 36 44Z', '#b6bec8', INK, 2.2);
    P(c, 'M40 29 L60 29', null, INK, 3.8);
    C(c, 45, 29, 1.5, '#7fe0ff');
    C(c, 55, 29, 1.5, '#7fe0ff');
    P(c, 'M58 14 L55 20 L59 24 M40 66 L44 70', null, INK, 1.4);
    C(c, 39, 50, 3, '#6fa85c');
    C(c, 62, 68, 2.4, '#6fa85c');
  },
  balloon(c) {
    P(c, 'M43 64 L41 75 M57 64 L59 75', null, INK, 1.6);
    P(c, 'M50 4 C21 4 13 28 21 44 C27 55 40 60 44 65 L56 65 C60 60 73 55 79 44 C87 28 79 4 50 4Z', '#e0503f', INK, 2.6);
    P(c, 'M50 4 C39 20 39 48 46 65 L54 65 C61 48 61 20 50 4Z', CLOTH, INK, 1.6);
    P(c, 'M28 14 C24 28 28 46 40 60 M72 14 C76 28 72 46 60 60', null, '#a8332a', 1.8);
    R(c, 44, 63.5, 12, 4, 1.5, GOLD, INK, 1.4);
    R(c, 39, 74, 22, 14, 3, '#b9813f', INK, 2.2);
    P(c, 'M39 79 L61 79 M39 84 L61 84 M46 74 L46 88 M54 74 L54 88', null, '#7a5230', 1.2);
  },
  clay(c) {
    person(c, { skin: '#d19a6a', top: '#b9774a', legs: '#a86a40', boots: '#8a5632', sleeve: '#b9774a', glove: '#d19a6a', hair: '#a86a40', eye: '#5a3520', belt: '#a86a40', hold: 'spear' });
    C(c, 50, 13, 4.6, '#a86a40', INK, 1.8);
    P(c, 'M57 22 L54 27 L58 31 M42 52 L46 57 L43 62', null, '#5a3520', 1.4);
  },
  tin(c) {
    stick(c, 50, 14, 50, 5, IRON, 1.8);
    C(c, 50, 5, 3, '#ff6b5a', INK, 1.4);
    for (const x of [38, 52]) R(c, x, 70, 10, 18, 2, '#8fa0b3', INK, 2);
    for (const [x0, x1] of [[34, 24], [66, 76]]) {
      stick(c, x0, 50, x1, 64, '#8fa0b3', 5);
      C(c, x1, 66, 4.4, IRON, INK, 1.8);
    }
    R(c, 32, 44, 36, 28, 4, '#c0392b', INK);
    R(c, 40, 50, 20, 12, 2, '#2c2f3d', INK, 1.6);
    C(c, 45, 56, 2.4, '#7be06a');
    C(c, 55, 56, 2.4, '#ffd45a');
    R(c, 35, 14, 30, 28, 5, '#b4bfce', INK);
    C(c, 43.5, 26, 4.6, '#ffe24d', INK, 1.8);
    C(c, 56.5, 26, 4.6, '#ffe24d', INK, 1.8);
    R(c, 42, 34, 16, 5, 1, '#2c2f3d', INK, 1.4);
    P(c, 'M46 34 L46 39 M50 34 L50 39 M54 34 L54 39', null, STEEL, 1.2);
    for (const [x, y] of [[38, 17], [62, 17], [38, 39], [62, 39]]) C(c, x, y, 1.2, IRON);
  },
  catapult(c) {
    R(c, 12, 70, 76, 8, 2, WOOD, INK);
    R(c, 12, 56, 18, 15, 2, IRON, INK, 2);
    stick(c, 36, 72, 50, 36, WOOD, 4);
    stick(c, 64, 72, 50, 36, WOOD, 4);
    stick(c, 20, 66, 80, 22, '#a8743f', 4);
    C(c, 81, 23, 9.5, '#7a5230', INK, 2);
    C(c, 81, 18, 7, '#aab4c2', INK, 2);
    C(c, 79, 16, 2, 'rgba(255,255,255,0.5)');
    C(c, 50, 36, 3.6, STEEL, INK, 1.6);
    wheel(c, 26, 82, 8);
    wheel(c, 74, 82, 8);
  },
  steam(c) {
    C(c, 70, 9, 6, '#dfe3ea', INK, 1.6);
    C(c, 79, 4.5, 4, '#dfe3ea', INK, 1.4);
    R(c, 60, 16, 10, 22, 2, '#2c2f3d', INK, 2);
    R(c, 57.5, 14, 15, 5, 2, IRON, INK, 1.8);
    R(c, 14, 34, 34, 36, 4, '#b5442e', INK);
    R(c, 20, 40, 16, 13, 2, '#9fe3f0', INK, 1.8);
    R(c, 44, 38, 42, 32, 14, '#3f8a7a', INK);
    P(c, 'M58 39 L58 69 M72 39 L72 69', null, GOLD, 2.2);
    C(c, 86, 54, 4.4, '#ffe24d', INK, 1.6);
    R(c, 10, 68, 80, 7, 2, IRON, INK, 2);
    wheel(c, 28, 78, 12, '#4a5568');
    wheel(c, 56, 80, 9, '#4a5568');
    wheel(c, 76, 80, 9, '#4a5568');
  },
  automaton(c) {
    person(c, { skin: '#e0b04a', top: '#b9813f', legs: '#8a6238', boots: '#5a3d2a', sleeve: '#c99a4a', glove: '#e0b04a', hat: 'bald', noFace: true, belt: '#5a3d2a' });
    c.save();
    c.translate(50, 88);
    c.scale(0.92, 0.92);
    c.translate(-50, -88);
    stick(c, 50, 16, 50, 7, IRON, 1.8);
    C(c, 50, 6, 3, '#7fe0ff', INK, 1.4);
    C(c, 44.5, 29, 3.6, '#7fe0ff', INK, 1.6);
    C(c, 55.5, 29, 3.6, '#7fe0ff', INK, 1.6);
    R(c, 43, 36, 14, 4.4, 1, '#3d2819', INK, 1.2);
    P(c, 'M46.5 36 L46.5 40.4 M50 36 L50 40.4 M53.5 36 L53.5 40.4', null, '#e0b04a', 1);
    spin(c, 50, 56, 8, () => R(c, 48.4, 47.4, 3.2, 4, 0.6, '#f0c04a', INK, 1));
    C(c, 50, 56, 6, '#f0c04a', INK, 1.6);
    C(c, 50, 56, 2, '#3d2819');
    C(c, 36, 30, 2, IRON, INK, 1);
    C(c, 64, 30, 2, IRON, INK, 1);
    c.restore();
  },
  airship(c) {
    P(c, 'M34 52 L38 64 M62 52 L58 64', null, INK, 1.6);
    P(c, 'M82 26 L96 14 L96 33Z M82 42 L96 54 L96 35Z', '#c0392b', INK, 2);
    E(c, 47, 34, 40, 20, '#d8c49a', INK, 2.6);
    P(c, 'M28 17 C23 28 23 40 28 51 M47 14 L47 54 M66 17 C71 28 71 40 66 51', null, '#a08a62', 1.6);
    P(c, 'M10 30 C24 22 60 20 84 28', null, 'rgba(255,255,255,0.45)', 2.4);
    R(c, 34, 63, 28, 12, 5, '#7a5230', INK, 2.2);
    for (const x of [41, 48, 55]) C(c, x, 69, 2.2, '#ffe24d', INK, 1);
    stick(c, 62, 69, 69, 69, IRON, 1.8);
    E(c, 70, 69, 1.8, 7, STEEL, INK, 1.4);
  },
  tank(c) {
    P(c, 'M56 40 L88 24', null, INK, 10.5);
    P(c, 'M56 40 L88 24', null, '#4a5568', 6.4);
    P(c, 'M83 26.5 L89 23.5', null, IRON, 9.4);
    P(c, 'M34 46 C34 30 66 30 66 46Z', '#8fa0b3', INK);
    R(c, 44, 37, 12, 4, 1, '#14161d');
    P(c, 'M12 70 L20 46 L80 46 L88 70Z', '#6f7b8e', INK);
    P(c, 'M18 58 L82 58', null, '#4a5568', 2);
    for (const x of [26, 38, 50, 62, 74]) C(c, x, 52, 1.5, STEEL);
    P(c, 'M22 64 L26 50 M78 64 L74 50', null, '#4a5568', 1.6);
    R(c, 10, 68, 80, 8, 3, '#4a5568', INK, 2);
    for (const x of [22, 40, 60, 78]) wheel(c, x, 80, 8, '#2c2f3d');
  },
  // 보스
  tower(c) {
    stick(c, 60, 12, 60, 2, WOOD, 1.8);
    P(c, 'M61 2 L76 5 L61 9Z', '#c0392b', INK, 1.6);
    P(c, 'M28 84 L32 14 L68 14 L72 84Z', '#a8743f', INK, 2.6);
    P(c, 'M26 20 L26 8 L34 8 L34 14 L42 14 L42 8 L50 8 L50 14 L58 14 L58 8 L66 8 L66 14 L74 14 L74 8 L74 20Z', '#8a5c34', INK, 2.2);
    P(c, 'M30.6 38 L69.4 38 M29.4 60 L70.6 60', null, INK, 5);
    P(c, 'M30.6 38 L69.4 38 M29.4 60 L70.6 60', null, IRON, 2.6);
    P(c, 'M40 22 L39 84 M50 20 L50 84 M60 22 L61 84', null, '#7a5230', 1.4);
    for (const [x, y] of [[41, 28], [59, 28], [50, 47]]) R(c, x - 2.6, y - 5, 5.2, 10, 2, '#14161d');
    C(c, 41, 28, 1.3, '#ff5d5d');
    C(c, 59, 28, 1.3, '#ff5d5d');
    P(c, 'M42 84 L42 68 C42 62 58 62 58 68 L58 84Z', '#3d2819', INK, 2);
    wheel(c, 30, 84, 8);
    wheel(c, 70, 84, 8);
  },
  giant(c) {
    for (const x of [33, 53]) R(c, x, 70, 14, 18, 3, '#4a5568', INK, 2.2);
    for (const [x0, x1] of [[26, 14], [74, 86]]) {
      P(c, `M${x0} 40 L${x1} 62`, null, INK, 15);
      P(c, `M${x0} 40 L${x1} 62`, null, '#6f7b8e', 10.5);
      C(c, x1, 66, 9, '#8fa0b3', INK, 2.2);
    }
    P(c, 'M22 34 C22 24 78 24 78 34 L70 74 L30 74Z', '#8fa0b3', INK, 2.6);
    R(c, 39, 46, 22, 18, 3, '#14161d', INK, 2);
    P(c, 'M42 62 C44 54 46 58 50 50 C54 58 56 54 58 62Z', '#ff8a3a');
    P(c, 'M46 62 C47 58 49 60 50 56 C51 60 53 58 54 62Z', '#ffe24d');
    P(c, 'M39 52 L61 52 M39 58 L61 58', null, '#14161d', 1.6);
    for (const [x, y] of [[28, 36], [72, 36], [33, 68], [67, 68]]) C(c, x, y, 1.8, STEEL);
    C(c, 24, 32, 8, '#6f7b8e', INK, 2.2);
    C(c, 76, 32, 8, '#6f7b8e', INK, 2.2);
    R(c, 38, 6, 24, 22, 6, '#b4bfce', INK, 2.4);
    P(c, 'M41 16 L59 16', null, INK, 5);
    C(c, 45.5, 16, 1.9, '#ff5d5d');
    C(c, 54.5, 16, 1.9, '#ff5d5d');
    P(c, 'M46 22 L46 27 M50 22 L50 27 M54 22 L54 27', null, INK, 1.4);
  },
};

// ───── 라운드 순서대로의 적 50종
export const FOES = [
  { name: '농부', color: '#b9c48a', draw: human({ hat: 'straw', top: '#8a9a5b', legs: '#6b5a3a', hold: 'pitchfork' }) },
  { name: '나무꾼', color: '#d8907c', draw: human({ hat: 'cap', hatColor: '#b5442e', beard: '#6b4426', top: '#b5442e', sash: '#7a2a1c', legs: '#4a5a6b', hold: 'axe' }) },
  { name: '광부', color: '#aab4c2', draw: human({ hat: 'miner', top: '#5f6b7c', legs: '#3f4656', skin: '#e2b896', hold: 'pickaxe' }) },
  { name: '사냥꾼', color: '#b99a78', draw: human({ hat: 'feather', top: '#7a5a3a', legs: '#4f6b4a', belt: '#3a2a1c', hold: 'bow' }) },
  { name: '허수아비', color: '#ecd6a4', draw: MADE.scarecrow },
  { name: '민병', color: '#c9bb98', draw: human({ hat: 'cap', hatColor: '#7a5230', band: '#5a3d2a', top: '#9a8a6a', legs: '#5a5346', hold: 'club', off: 'round' }) },
  { name: '도적', color: '#9a9fb5', draw: human({ hat: 'hood', hatColor: '#3a3f52', mask: '#2a2d3a', top: '#4a4f63', legs: '#33374a', belt: '#7a5230', hold: 'dagger' }) },
  { name: '손수레', color: '#d6b48a', draw: MADE.cart },
  { name: '척후병', color: '#a9c79a', draw: human({ hat: 'feather', hatColor: '#3f6b9a', plume: CLOTH, cape: '#3f6b4a', top: '#6f8a5a', legs: '#5a4a3a', hold: 'sword' }) },
  { name: '창병', color: '#9ab4d6', draw: human({ hat: 'kettle', top: '#3f6b9a', legs: '#4a4f63', belt: '#3a2a1c', hold: 'spear' }) },
  { name: '궁수', color: '#a5d6a0', draw: human({ hat: 'hood', hatColor: '#3f7a48', top: '#4f8a4a', legs: '#5a4a3a', belt: '#3a2a1c', hold: 'bow' }) },
  { name: '방패병', color: '#d89a8a', draw: human({ hat: 'helm', top: '#b5442e', armor: STEEL, legs: '#4a4f63', hold: 'sword', off: 'shield' }) },
  { name: '목각 인형', color: '#e8c9a0', draw: MADE.puppet },
  { name: '검사', color: '#e6e2d6', draw: human({ hat: 'band', hair: '#2c2f3d', hatColor: '#3f6b9a', top: CLOTH, sash: '#3f6b9a', legs: '#2c2f3d', hold: 'sword' }) },
  { name: '석궁병', color: '#b9a2d6', draw: human({ hat: 'kettle', top: '#6b4a8a', legs: '#4a4f63', belt: '#3a2a1c', hold: 'crossbow' }) },
  { name: '북치기', color: '#e09a90', draw: human({ hat: 'feather', hatColor: '#c0392b', plume: CLOTH, top: '#22508a', legs: CLOTH, drum: true, hold: 'drumstick', off: 'drumstick' }) },
  { name: '화약 수레', color: '#d6b48a', draw: MADE.powder },
  { name: '기수', color: '#8fb0e0', draw: human({ hat: 'helm', plume: '#f0c04a', top: '#22508a', armor: STEEL, legs: '#4a4f63', hold: 'banner', flag: '#f0c04a' }) },
  { name: '수도승', color: '#c9a87a', draw: human({ hat: 'tonsure', robe: true, top: '#8a6238', belt: '#e6d3a3', hold: 'pole' }) },
  { name: '도끼병', color: '#c4a98a', draw: human({ hat: 'horned', beard: '#b5442e', top: '#6b5a3a', legs: '#4a3f33', belt: '#3a2a1c', hold: 'greataxe' }) },
  { name: '연금술사', color: '#8fd6c6', draw: human({ hat: 'goggles', robe: true, top: '#3f8a7a', trim: GOLD, hold: 'flask' }) },
  { name: '태엽 인형', color: '#f0a09a', draw: MADE.windup },
  { name: '용병', color: '#c4a98a', draw: human({ hat: 'bandana', patch: true, top: '#5a4a3a', armor: '#8a6238', legs: '#3f3a33', hold: 'sword', off: 'round' }) },
  { name: '대포', color: '#9aa6b8', draw: MADE.cannon },
  { name: '마법사', color: '#9aa6f0', draw: human({ hat: 'wizard', beard: '#f1ecdf', longBeard: true, robe: true, top: '#3f4fb0', trim: GOLD, hold: 'staff' }) },
  { name: '자객', color: '#8a8fa6', draw: human({ hat: 'hood', hatColor: '#1d1f2a', mask: '#8f1c30', top: '#1d1f2a', sleeve: '#2c2f3d', legs: '#1d1f2a', boots: '#14161d', hold: 'dagger', off: 'dagger' }) },
  { name: '석상', color: '#c0c7d0', draw: MADE.statue },
  { name: '성기사', color: '#f3ead0', draw: human({ hat: 'full', hatColor: CLOTH, plume: GOLD, top: CLOTH, armor: CLOTH, cape: GOLD, legs: '#b4bfce', boots: '#8fa0b3', hold: 'mace', off: 'shield', shield: CLOTH }) },
  { name: '철갑병', color: '#9aa6b8', draw: human({ hat: 'full', hatColor: IRON, top: '#4a5568', armor: IRON, legs: '#4a5568', boots: '#2c2f3d', glove: IRON, hold: 'halberd' }) },
  { name: '열기구', color: '#f0a094', draw: MADE.balloon },
  { name: '사제', color: '#f3eedf', draw: human({ hair: '#8a5c34', robe: true, top: CLOTH, trim: '#3f6b9a', hold: 'staff', orb: '#ffd45a', off: 'book', book: '#3f6b9a' }) },
  { name: '광전사', color: '#e8b890', draw: human({ hat: 'horned', hatColor: '#8a5c34', beard: '#d9722e', top: '#e8b890', sleeve: '#e8b890', sash: '#6b4426', legs: '#5a4a3a', belt: '#3a2a1c', hold: 'axe', off: 'axe' }) },
  { name: '흙 인형', color: '#d9a880', draw: MADE.clay },
  { name: '총병', color: '#e09a90', draw: human({ hat: 'tricorn', top: '#b5442e', sash: CLOTH, legs: CLOTH, hold: 'musket' }) },
  { name: '주술사', color: '#b39ad0', draw: human({ hat: 'hood', hatColor: '#5a3a7a', mask: CLOTH, robe: true, top: '#5a3a7a', trim: '#9be04a', hold: 'staff', orb: '#9be04a' }) },
  { name: '깡통 병정', color: '#c9d0da', draw: MADE.tin },
  { name: '기사', color: '#b3bdcc', draw: human({ hat: 'full', plume: '#e0503f', top: '#3f6b9a', armor: STEEL, legs: '#8fa0b3', boots: IRON, glove: STEEL, hold: 'sword', off: 'shield', shield: '#3f6b9a' }) },
  { name: '투석기', color: '#d6b48a', draw: MADE.catapult },
  { name: '점술사', color: '#c2a6e6', draw: human({ hat: 'turban', robe: true, top: '#7b4fb0', trim: GOLD, off: 'orb' }) },
  { name: '근위병', color: '#e09a90', draw: human({ hat: 'bearskin', top: '#c0392b', sash: CLOTH, belt: CLOTH, legs: '#22304f', hold: 'halberd' }) },
  { name: '발명가', color: '#e6d3a3', draw: human({ hat: 'goggles', hair: '#d9722e', top: CLOTH, armor: '#8a6238', legs: '#5a4a3a', hold: 'wrench' }) },
  { name: '증기 전차', color: '#8fd6c6', draw: MADE.steam },
  { name: '검투사', color: '#e0b98a', draw: human({ hat: 'crest', top: '#e8b890', sleeve: '#e8b890', sash: '#8a5c34', belt: GOLD, legs: '#8a5c34', boots: '#6b4426', hold: 'sword', off: 'round', shield: '#c98a3a' }) },
  { name: '자동인형', color: '#f0d08a', draw: MADE.automaton },
  { name: '대주교', color: '#f3eedf', draw: human({ hat: 'mitre', beard: '#f1ecdf', robe: true, top: CLOTH, trim: '#c0392b', cape: '#c0392b', hold: 'crozier' }) },
  { name: '비행선', color: '#e6d6b0', draw: MADE.airship },
  { name: '용사', color: '#f0d890', draw: human({ hat: 'band', hair: '#f0c04a', hatColor: '#c0392b', cape: '#c0392b', top: '#3f6b9a', armor: '#dfe6ee', legs: '#4a4f63', hold: 'greatsword', blade: '#bfefff', off: 'shield', shield: '#22508a' }) },
  { name: '철갑 전차', color: '#9aa6b8', draw: MADE.tank },
  { name: '현자', color: '#c9ced9', draw: human({ hat: 'hood', hatColor: '#8a93a6', beard: '#f1ecdf', longBeard: true, robe: true, top: '#8a93a6', trim: CLOTH, hold: 'staff', orb: '#ffd45a', off: 'book', book: '#8a5c34' }) },
  { name: '친위대', color: '#a08a8a', draw: human({ hat: 'full', hatColor: '#2c2f3d', plume: GOLD, eyeGlow: '#ff5d5d', top: '#1d1f2a', armor: '#2c2f3d', cape: '#7b2a2a', legs: '#1d1f2a', boots: '#14161d', glove: '#2c2f3d', hold: 'halberd' }) },
];

// ───── 보스 5종. 10라운드마다 하나씩 차례로 나온다.
export const BOSSES = [
  { name: '대장', color: '#d89a8a', draw: human({ hat: 'full', plume: '#e0503f', top: '#b5442e', armor: STEEL, cape: '#b5442e', legs: '#8fa0b3', boots: IRON, glove: STEEL, hold: 'greatsword', off: 'shield' }) },
  { name: '공성탑', color: '#d6b48a', draw: MADE.tower },
  { name: '장군', color: '#8f9ec4', draw: human({ hat: 'bicorne', beard: '#5a3a22', top: '#22304f', epaulet: GOLD, sash: '#c0392b', medals: true, cape: '#22304f', legs: CLOTH, hold: 'sword' }) },
  { name: '강철 거인', color: '#9aa6b8', draw: MADE.giant },
  { name: '왕', color: '#e0a0a8', draw: human({ hat: 'crown', hair: '#d9d4c7', beard: '#d9d4c7', longBeard: true, robe: true, top: '#b02a3a', trim: CLOTH, cape: '#7b4fb0', hold: 'staff', orb: '#ffd45a', off: 'orb' }) },
];
