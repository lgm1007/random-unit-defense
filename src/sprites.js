// 유닛 45종과 적의 그림. 모두 100×100 좌표 위에 코드로 그린다.
// 등급은 테두리 색과 아래쪽 마름모 개수로, 계열은 받침 모양(원·둥근 사각·육각)으로 구분한다.
import { UNITS, GRADES } from './units.js';

const INK = '#15161d';
const TAU = Math.PI * 2;

// ───── 그리기 도우미
function P(ctx, d, fill, stroke, lw = 2.4) {
  const p = new Path2D(d);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(p);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke(p);
  }
}
function C(ctx, x, y, r, fill, stroke, lw = 2.4) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}
function E(ctx, x, y, rx, ry, fill, stroke, lw = 2.4, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}
function R(ctx, x, y, w, h, r, fill, stroke, lw = 2.4) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}
// 눈 두 개. 반짝임을 하나씩 찍는다.
function eyes(ctx, x1, x2, y, r = 2.8, color = INK) {
  for (const x of [x1, x2]) {
    C(ctx, x, y, r, color);
    C(ctx, x - r * 0.3, y - r * 0.35, r * 0.34, '#ffffff');
  }
}
// 가운데를 축으로 좌우를 뒤집어 한 번 더 그린다.
function mirror(ctx, draw) {
  draw();
  ctx.save();
  ctx.translate(100, 0);
  ctx.scale(-1, 1);
  draw();
  ctx.restore();
}
// (cx, cy) 를 중심으로 n 번 돌려 가며 그린다.
function spin(ctx, cx, cy, n, draw, offset = 0) {
  for (let i = 0; i < n; i += 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(offset + (i * TAU) / n);
    ctx.translate(-cx, -cy);
    draw(i);
    ctx.restore();
  }
}
function grad(ctx, x0, y0, x1, y1, ...stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

const FLAME = 'M50 18 C58 32 71 42 71 58 A21 21 0 0 1 29 58 C29 47 37 42 41 32 C44 36 48 30 50 18Z';

// ───── 유닛 그림
const FIGURES = {
  // 정령형 · 불꽃
  'flame-1'(c) {
    P(c, FLAME, '#ff8a2b', INK);
    P(c, 'M50 40 C55 48 61 53 61 62 A11 11 0 0 1 39 62 C39 55 45 50 50 40Z', '#ffd65c');
    eyes(c, 44, 56, 61, 2.6);
  },
  'flame-2'(c) {
    glow(c, 50, 54, 34, 'rgba(120,230,255,0.35)');
    P(c, 'M54 14 C60 28 76 38 73 58 A23 23 0 0 1 27 58 C26 47 33 44 35 35 C40 40 45 37 45 29 C50 28 54 22 54 14Z', '#3fc3e6', INK);
    P(c, 'M51 38 C56 46 63 52 62 62 A12 12 0 0 1 38 62 C38 55 44 52 46 46 C49 46 51 42 51 38Z', '#d4f7ff');
    P(c, 'M18 40 C22 46 25 49 24 54 A6 6 0 0 1 13 53 C13 48 17 46 18 40Z', '#7fdcf2', INK, 2);
    P(c, 'M82 24 C85 29 88 32 87 36 A5 5 0 0 1 78 36 C78 31 81 29 82 24Z', '#7fdcf2', INK, 2);
    P(c, 'M40 58 Q44 54 48 58 M52 58 Q56 54 60 58', null, INK, 2.6);
    P(c, 'M45 66 Q50 70 55 66', null, INK, 2.2);
  },
  'flame-3'(c) {
    E(c, 50, 80, 26, 6, '#4a2418', INK);
    P(c, 'M50 8 C62 26 78 38 76 60 A26 23 0 0 1 24 60 C22 44 29 40 33 28 C37 35 42 33 42 24 C46 24 50 18 50 8Z', '#e8452a', INK);
    P(c, 'M50 28 C58 40 68 48 67 62 A17 17 0 0 1 33 62 C32 52 38 48 40 40 C44 44 48 38 50 28Z', '#ff9a2e');
    P(c, 'M50 46 C54 52 59 56 59 64 A9 9 0 0 1 41 64 C41 58 46 55 50 46Z', '#ffe36a');
    P(c, 'M20 46 C17 54 16 60 20 67 C23 61 24 55 20 46Z M80 46 C83 54 84 60 80 67 C77 61 76 55 80 46Z', '#ff9a2e', INK, 2);
    eyes(c, 44, 56, 64, 2.6);
  },
  'flame-4'(c) {
    P(c, 'M44 26 C46 18 50 14 52 8 C56 16 60 20 58 28Z', '#ff9a2e', INK, 2);
    P(c, 'M24 50 C24 32 36 24 50 24 C64 24 76 32 76 50 L80 68 C78 78 66 84 50 84 C34 84 22 78 20 68Z', '#3b2b2c', INK);
    P(c, 'M30 40 L38 48 L34 58 L42 66 M70 38 L62 46 L68 56 L60 62 M46 26 L50 36 L46 42 M50 84 L52 76 L48 70', null, '#ff7a1f', 3);
    P(c, 'M30 40 L38 48 L34 58 L42 66 M70 38 L62 46 L68 56 L60 62 M46 26 L50 36 L46 42 M50 84 L52 76 L48 70', null, '#ffd65c', 1.1);
    P(c, 'M34 50 L46 54 L36 57Z M66 50 L54 54 L64 57Z', '#ffd65c', '#ff7a1f', 1.4);
    P(c, 'M40 70 L46 67 L50 71 L54 67 L60 70 L56 75 L44 75Z', '#ff7a1f', INK, 1.6);
  },
  'flame-5'(c) {
    glow(c, 50, 50, 46, 'rgba(255,200,80,0.45)');
    spin(c, 50, 50, 12, (i) => P(c, i % 2 ? 'M46 24 L50 10 L54 24Z' : 'M45 24 L50 5 L55 24Z', i % 2 ? '#ff8a2b' : '#ffc23a', INK, 1.8));
    C(c, 50, 50, 26, '#ffb52e', INK);
    C(c, 50, 50, 21, '#ffe680');
    P(c, 'M38 48 Q42 43 46 48 M54 48 Q58 43 62 48', null, '#8a4b12', 2.6);
    P(c, 'M42 58 Q50 65 58 58', null, '#8a4b12', 2.4);
    C(c, 36, 56, 3, 'rgba(255,120,60,0.55)');
    C(c, 64, 56, 3, 'rgba(255,120,60,0.55)');
  },

  // 정령형 · 서리
  'frost-1'(c) {
    P(c, 'M18 74 C30 62 50 60 82 68 C66 84 36 86 18 74Z', '#4fae5b', INK);
    P(c, 'M22 74 C40 72 60 70 80 68', null, '#2f7f42', 1.8);
    P(c, 'M50 16 C60 32 68 42 68 53 A18 18 0 0 1 32 53 C32 42 40 32 50 16Z', '#7fd3ff', INK);
    P(c, 'M42 44 C40 50 40 56 44 61', null, '#e8f8ff', 3);
    eyes(c, 45, 57, 54, 2.6);
  },
  'frost-2'(c) {
    spin(c, 50, 50, 6, () => {
      P(c, 'M50 50 L42 32 L50 12 L58 32Z', '#c9eeff', '#3f8fc4', 2);
      P(c, 'M50 46 L50 18', null, '#7fbfe6', 1.6);
    });
    spin(c, 50, 50, 6, () => P(c, 'M50 50 L46 38 L50 30 L54 38Z', '#8fd0f5', '#3f8fc4', 1.6), Math.PI / 6);
    C(c, 50, 50, 11, '#f4fbff', '#3f8fc4', 2);
    eyes(c, 46, 54, 50, 2.2);
  },
  'frost-3'(c) {
    P(c, 'M26 78 C36 86 58 86 72 76 M34 70 C28 74 22 72 20 66 M78 64 C82 70 78 76 72 74', null, '#a8d8f5', 2.6);
    P(c, 'M24 58 A14 14 0 0 1 32 34 A19 19 0 0 1 66 30 A15 15 0 0 1 78 58 Q50 66 24 58Z', '#eaf5ff', INK);
    P(c, 'M30 52 Q36 46 44 50 M58 40 Q64 36 70 42', null, '#a9c8e4', 2);
    eyes(c, 43, 59, 46, 2.8);
    P(c, 'M47 54 Q51 57 55 54', null, INK, 2);
    for (const [x, y, r] of [[22, 22, 2.4], [82, 26, 2], [14, 46, 1.8], [86, 48, 2.4], [50, 14, 2]]) C(c, x, y, r, '#ffffff');
  },
  'frost-4'(c) {
    mirror(c, () => {
      P(c, 'M20 50 L30 36 L37 58 L28 74Z', grad(c, 20, 36, 37, 74, '#d8f4ff', '#58a9dc'), INK);
      P(c, 'M30 36 L29 60 L28 74', null, '#eaf9ff', 1.4);
    });
    P(c, 'M50 12 L68 32 L64 72 L50 88 L36 72 L32 32Z', grad(c, 32, 12, 68, 88, '#f0fbff', '#4aa0d8'), INK);
    P(c, 'M50 12 L50 88 M32 32 L50 44 L68 32 M36 72 L50 62 L64 72', null, 'rgba(255,255,255,0.75)', 1.4);
    P(c, 'M38 44 L47 47 L38 50Z M62 44 L53 47 L62 50Z', '#12406a', '#bff3ff', 1.2);
  },
  'frost-5'(c) {
    P(c, 'M26 86 L35 48 C36 36 64 36 65 48 L74 86Z', grad(c, 30, 40, 70, 86, '#5f8fd8', '#2a4b8f'), INK);
    P(c, 'M26 86 Q30 80 34 86 Q38 80 42 86 Q46 80 50 86 Q54 80 58 86 Q62 80 66 86 Q70 80 74 86', '#f4fbff', INK, 1.8);
    P(c, 'M34 52 Q50 62 66 52 L64 44 Q50 52 36 44Z', '#f4fbff', INK, 1.8);
    spin(c, 50, 70, 6, () => P(c, 'M50 70 L50 61 M50 64 L47 62 M50 64 L53 62', null, '#dff4ff', 1.8));
    C(c, 50, 38, 12, '#eaf6ff', INK);
    P(c, 'M37 31 L38 14 L44 25 L50 9 L56 25 L62 14 L63 31Z', '#9fe2ff', INK);
    P(c, 'M44 25 L50 9 L56 25', null, '#ffffff', 1.4);
    P(c, 'M43 37 L48 39 L43 41Z M57 37 L52 39 L57 41Z', '#2a6fd0');
    P(c, 'M46 45 Q50 47 54 45', null, '#5a7fa8', 1.8);
  },

  // 정령형 · 번개
  'storm-1'(c) {
    glow(c, 50, 52, 32, 'rgba(190,230,255,0.4)');
    spin(c, 50, 52, 7, () => P(c, 'M50 34 L46 28 L53 25 L48 18', null, '#ffe24d', 2.8));
    C(c, 50, 52, 17, '#fff3a6', INK);
    P(c, 'M39 46 C41 40 46 37 51 37', null, '#ffffff', 2.6);
    eyes(c, 44, 56, 52, 2.8);
    P(c, 'M46 59 Q50 62 54 59', null, INK, 2);
    P(c, 'M16 62 L22 66 L18 71 L25 75 M84 60 L78 65 L83 69 L76 74', null, '#9fe6ff', 2.4);
  },
  'storm-2'(c) {
    glow(c, 50, 50, 36, 'rgba(255,230,110,0.3)');
    P(c, 'M58 10 L28 52 L46 52 L38 90 L74 42 L55 42 L66 10Z', '#ffd93b', INK);
    P(c, 'M58 16 L38 46 L50 46', null, '#fff6b8', 2.4);
    eyes(c, 46, 56, 46, 2.4);
    P(c, 'M48 52 Q51 54 54 52', null, INK, 1.8);
  },
  'storm-3'(c) {
    P(c, 'M52 56 L42 72 L50 72 L44 90 L62 68 L53 68 L58 56Z', '#ffd93b', INK, 2);
    P(c, 'M22 54 A14 14 0 0 1 30 30 A20 20 0 0 1 66 26 A16 16 0 0 1 80 54 Q50 62 22 54Z', '#5a5f92', INK);
    P(c, 'M30 44 Q38 38 46 44 M56 34 Q64 30 72 38', null, '#7f86bd', 2.2);
    P(c, 'M36 40 L46 44 M64 40 L54 44', null, INK, 2.6);
    C(c, 42, 47, 3, '#fff6b8', INK, 1.4);
    C(c, 58, 47, 3, '#fff6b8', INK, 1.4);
    P(c, 'M26 68 L30 76 M72 66 L68 76', null, '#8fd3ff', 2.4);
  },
  'storm-4'(c) {
    P(c, 'M76 24 L70 34 L75 34 L71 44', null, '#ffe24d', 3);
    P(c, 'M74 40 L78 86', null, '#7a5a3a', 3.4);
    C(c, 74, 22, 5, '#ffe24d', INK, 1.8);
    P(c, 'M24 86 L34 46 C34 28 44 18 50 12 C56 18 66 28 66 46 L76 86Z', grad(c, 30, 12, 70, 86, '#6a55c2', '#34296e'), INK);
    P(c, 'M38 48 C38 36 44 30 50 30 C56 30 62 36 62 48 C62 56 56 60 50 60 C44 60 38 56 38 48Z', '#17142b', INK, 1.8);
    P(c, 'M42 46 L48 48 L42 50Z M58 46 L52 48 L58 50Z', '#ffe24d');
    P(c, 'M42 68 L50 62 L58 68 M36 86 L44 70 M64 86 L56 70', null, '#8f7be0', 2);
  },
  'storm-5'(c) {
    mirror(c, () => P(c, 'M22 52 L10 68 L18 68 L12 86 L28 64 L20 64 L26 52Z', '#ffe24d', INK, 2));
    P(c, 'M22 60 A15 15 0 0 1 28 34 A22 20 0 0 1 72 34 A15 15 0 0 1 78 60 C70 72 62 68 58 76 C54 70 46 70 42 76 C38 68 30 72 22 60Z', '#3d4184', INK);
    P(c, 'M30 46 Q36 40 42 44 M58 44 Q64 40 70 46', null, '#6c72bd', 2.2);
    P(c, 'M34 44 L46 48 M66 44 L54 48', null, INK, 3);
    P(c, 'M38 50 L46 51 L39 54Z M62 50 L54 51 L61 54Z', '#ffffff');
    P(c, 'M34 30 L32 12 L41 22 L50 8 L59 22 L68 12 L66 30Z', '#ffc93a', INK);
    C(c, 50, 23, 2.8, '#ff5d73', INK, 1.2);
    C(c, 39, 25, 1.8, '#7fdcf2');
    C(c, 61, 25, 1.8, '#7fdcf2');
  },

  // 짐승형 · 발톱
  'claw-1'(c) {
    mirror(c, () => {
      P(c, 'M27 46 L29 20 L47 35Z', '#d9a066', INK);
      P(c, 'M31 40 L32 27 L41 35Z', '#f2b9a6');
    });
    E(c, 50, 56, 24, 21, '#d9a066', INK);
    P(c, 'M44 37 L45 44 M50 36 L50 44 M56 37 L55 44', null, '#a06a36', 2.4);
    E(c, 50, 64, 11, 8, '#f6e2c4');
    eyes(c, 40, 60, 53, 3.2);
    P(c, 'M47 59 L53 59 L50 63Z', '#e98a8a', INK, 1.4);
    P(c, 'M50 63 Q46 68 42 65 M50 63 Q54 68 58 65', null, INK, 1.8);
    P(c, 'M34 62 L20 60 M34 66 L21 69 M66 62 L80 60 M66 66 L79 69', null, '#f6e2c4', 1.4);
  },
  'claw-2'(c) {
    mirror(c, () => {
      P(c, 'M30 42 L27 16 L45 32Z', '#c98a4a', INK);
      P(c, 'M27 16 L23 5', null, INK, 3);
    });
    P(c, 'M50 28 C65 28 73 38 73 50 L84 66 L69 67 C65 76 57 80 50 80 C43 80 35 76 31 67 L16 66 L27 50 C27 38 35 28 50 28Z', '#c98a4a', INK);
    mirror(c, () => P(c, 'M27 52 L18 65 L30 66Z', '#f1dcbd'));
    E(c, 50, 66, 11, 9, '#f6e7cf');
    for (const [x, y] of [[40, 36], [50, 33], [60, 36], [45, 41], [55, 41], [33, 56], [67, 56]]) C(c, x, y, 1.7, '#6b4420');
    mirror(c, () => {
      P(c, 'M34 50 Q40 44 47 51 Q40 55 34 50Z', '#ffd34d', INK, 1.6);
      E(c, 41, 50, 1.3, 3, INK);
    });
    P(c, 'M47 61 L53 61 L50 65Z', '#3a2418');
    P(c, 'M50 65 Q46 70 42 67 M50 65 Q54 70 58 67', null, INK, 1.8);
  },
  'claw-3'(c) {
    P(c, 'M50 88 L37 73 L24 54 L27 32 L18 8 L40 25 L50 22 L60 25 L82 8 L73 32 L76 54 L63 73Z', '#aab4c4', INK);
    mirror(c, () => P(c, 'M24 16 L29 32 L38 27Z', '#5b6474'));
    P(c, 'M40 25 L50 22 L60 25 L56 40 L50 44 L44 40Z', '#7c8798');
    P(c, 'M50 88 L39 72 L43 54 L50 48 L57 54 L61 72Z', '#f1f4f8', INK, 1.8);
    mirror(c, () => P(c, 'M30 43 L45 48 L34 52Z', '#7fd8ff', INK, 1.6));
    C(c, 38, 48, 1.6, INK);
    C(c, 62, 48, 1.6, INK);
    P(c, 'M45 76 L55 76 L50 83Z', INK);
    P(c, 'M44 66 L47 71 M56 66 L53 71', null, '#9aa5b6', 1.6);
  },
  'claw-4'(c) {
    mirror(c, () => {
      C(c, 29, 33, 9.5, '#23232f', '#7a7aa6');
      C(c, 29, 34, 4.5, '#4a3550');
    });
    E(c, 50, 56, 26, 23, '#23232f', '#7a7aa6');
    P(c, 'M30 44 Q40 34 50 38 Q60 34 70 44', null, '#3b3b52', 3);
    mirror(c, () => {
      P(c, 'M32 52 Q40 44 48 54 Q40 58 32 52Z', '#d8f24d', INK, 1.4);
      E(c, 41, 52, 1.4, 3.4, INK);
    });
    E(c, 50, 68, 10, 7, '#34344a');
    P(c, 'M46 63 L54 63 L50 68Z', '#c47a8a');
    P(c, 'M50 68 Q46 73 42 70 M50 68 Q54 73 58 70', null, '#7a7aa6', 1.8);
    for (const [x, y] of [[38, 66], [36, 70], [62, 66], [64, 70]]) C(c, x, y, 1, '#7a7aa6');
  },
  'claw-5'(c) {
    mirror(c, () => {
      C(c, 27, 31, 10, '#f4f4ee', INK);
      C(c, 27, 31, 5, '#2a2a33');
    });
    E(c, 50, 55, 28, 25, '#f6f6f1', INK);
    P(c, 'M50 30 L47 42 L50 39 L53 42Z M40 32 L41 42 L45 38Z M60 32 L59 42 L55 38Z', '#22222b');
    mirror(c, () => P(c, 'M22 50 L33 53 L23 57Z M24 62 L35 62 L27 68Z', '#22222b'));
    mirror(c, () => {
      P(c, 'M33 50 Q40 43 48 51 Q40 56 33 50Z', '#58c8ff', INK, 1.6);
      C(c, 41, 50, 2, INK);
    });
    E(c, 50, 67, 12, 9, '#ffffff');
    P(c, 'M45 60 L55 60 L50 66Z', '#f08aa0', INK, 1.4);
    P(c, 'M50 66 Q45 72 40 68 M50 66 Q55 72 60 68', null, INK, 2);
    P(c, 'M43 70 L45 78 L47 71Z M57 70 L55 78 L53 71Z', '#ffffff', INK, 1.4);
  },

  // 짐승형 · 독니
  'venom-1'(c) {
    mirror(c, () => {
      C(c, 34, 38, 11, '#6cc24a', INK);
      C(c, 34, 38, 6.5, '#ffffff', INK, 1.4);
      C(c, 35, 39, 3, INK);
    });
    E(c, 50, 60, 29, 20, '#6cc24a', INK);
    E(c, 50, 68, 19, 10, '#c9ef9a');
    P(c, 'M32 58 Q50 70 68 58', null, INK, 2.4);
    C(c, 30, 58, 3, 'rgba(255,140,140,0.6)');
    C(c, 70, 58, 3, 'rgba(255,140,140,0.6)');
  },
  'venom-2'(c) {
    P(c, 'M44 72 Q43 82 46 84 Q49 82 47 72Z', '#9be04a', INK, 1.4);
    E(c, 50, 60, 33, 21, '#8467b3', INK);
    E(c, 50, 70, 22, 9, '#c9b6e6');
    mirror(c, () => {
      C(c, 33, 42, 10, '#8467b3', INK);
      C(c, 33, 43, 6, '#ffa53a', INK, 1.4);
      R(c, 28.5, 41.6, 9, 2.8, 1.4, INK);
      P(c, 'M24 34 L42 38', null, INK, 3);
    });
    for (const [x, y, r] of [[22, 60, 3], [78, 58, 3.4], [50, 46, 2.6], [64, 50, 2.2], [36, 54, 2]]) C(c, x, y, r, '#ffb65c', INK, 1.2);
    P(c, 'M32 66 Q50 58 68 66', null, INK, 2.4);
  },
  'venom-3'(c) {
    P(c, 'M26 60 L20 46', null, '#c9a45a', 5);
    for (const [x, y, r] of [[19, 44, 4.2], [17, 37, 3.6], [16, 31, 3]]) C(c, x, y, r, '#e8d59a', INK, 1.6);
    E(c, 50, 76, 29, 10, '#c9a45a', INK);
    E(c, 50, 66, 23, 9, '#d6b26a', INK);
    P(c, 'M30 76 L36 72 L42 76 L48 72 L54 76 L60 72 L66 76 L72 72', null, '#8a6a2f', 2);
    P(c, 'M34 66 L40 62 L46 66 L52 62 L58 66 L64 62', null, '#8a6a2f', 2);
    P(c, 'M44 62 C36 46 44 34 58 32', null, INK, 13.5);
    P(c, 'M44 62 C36 46 44 34 58 32', null, '#d6b26a', 9);
    P(c, 'M76 26 L86 22 M76 26 L86 30', null, '#e8452a', 2);
    P(c, 'M52 26 C60 18 74 20 78 27 C74 36 60 38 52 34Z', '#c9a45a', INK);
    P(c, 'M58 24 L64 28 L58 30', null, '#8a6a2f', 1.8);
    C(c, 67, 26, 2.6, '#ffe24d', INK, 1.2);
    E(c, 67, 26, 0.8, 2.2, INK);
  },
  'venom-4'(c) {
    P(c, 'M50 76 C84 92 96 52 76 34', null, INK, 11);
    P(c, 'M50 76 C84 92 96 52 76 34', null, '#d8402a', 6.6);
    for (const [x, y] of [[68, 82], [82, 72], [86, 56], [80, 42]]) C(c, x, y, 4.4, '#e8563a', INK, 1.6);
    P(c, 'M78 36 L62 24 L72 20 C78 22 82 28 78 36Z', '#ff8a5c', INK, 2);
    mirror(c, () => {
      P(c, 'M40 48 L26 40', null, INK, 8);
      P(c, 'M40 48 L26 40', null, '#d8402a', 4.4);
      P(c, 'M28 42 C16 40 12 26 22 18 C22 26 26 28 30 26 C28 20 30 16 34 14 C40 24 38 38 28 42Z', '#e8563a', INK, 2);
      P(c, 'M38 58 L24 58 M38 64 L24 68 M40 70 L28 78', null, INK, 2.8);
    });
    E(c, 50, 58, 13, 19, '#d8402a', INK);
    P(c, 'M39 52 Q50 56 61 52 M38 60 Q50 64 62 60 M40 68 Q50 72 60 68', null, '#8f2218', 2);
    eyes(c, 46, 54, 44, 2);
  },
  'venom-5'(c) {
    mirror(c, () => {
      P(c, 'M34 40 L16 12 L44 28Z', '#e6dcb8', INK);
      P(c, 'M30 56 L10 50 L24 64 L12 70 L32 72Z', '#8a4fc2', INK, 2);
    });
    P(c, 'M50 90 C38 88 30 76 30 60 L28 42 L40 30 L50 26 L60 30 L72 42 L70 60 C70 76 62 88 50 90Z', grad(c, 30, 26, 70, 90, '#3b9a5f', '#1f5c3a'), INK);
    P(c, 'M50 26 L46 34 L50 40 L54 34Z M50 40 L47 47 L50 52 L53 47Z', '#8a4fc2', INK, 1.4);
    mirror(c, () => P(c, 'M33 50 L46 56 L35 60Z', '#ff5dd0', INK, 1.6));
    P(c, 'M38 68 C38 60 62 60 62 68 L58 82 C54 86 46 86 42 82Z', '#6cc27a', INK, 2);
    C(c, 45, 68, 1.8, INK);
    C(c, 55, 68, 1.8, INK);
    P(c, 'M42 80 L44 88 L47 82Z M58 80 L56 88 L53 82Z', '#ffffff', INK, 1.2);
    P(c, 'M50 84 Q49 93 51 96 Q53 93 51 84Z', '#b96cff');
  },

  // 짐승형 · 뿔
  'horn-1'(c) {
    mirror(c, () => {
      P(c, 'M40 34 C28 26 24 14 32 6 C32 16 38 22 46 28Z', '#8f7c64', INK);
      P(c, 'M33 12 L37 14 M32 19 L37 20 M35 25 L40 25', null, '#5f5040', 1.6);
      P(c, 'M35 44 L14 42 L33 54Z', '#ece6d8', INK);
    });
    P(c, 'M33 40 C33 28 67 28 67 40 L61 72 C59 82 41 82 39 72Z', '#f1ecdf', INK);
    mirror(c, () => R(c, 37, 46, 8, 5, 2.5, '#e0b040', INK, 1.4));
    R(c, 38.6, 47.4, 5, 2, 1, INK);
    R(c, 56.4, 47.4, 5, 2, 1, INK);
    P(c, 'M44 68 Q50 64 56 68 Q54 76 50 76 Q46 76 44 68Z', '#e7b7b0', INK, 1.6);
    P(c, 'M46 80 L50 94 L54 80', '#f1ecdf', INK, 2);
  },
  'horn-2'(c) {
    mirror(c, () => P(c, 'M26 38 L22 16 L42 28Z', '#5a3c2b', INK));
    P(c, 'M40 26 L43 12 L47 22 L50 9 L53 22 L57 12 L60 26Z', '#2f1f17', INK, 2);
    E(c, 50, 52, 28, 26, '#6f4b37', INK);
    P(c, 'M32 40 L44 46 M68 40 L56 46', null, INK, 3);
    C(c, 40, 49, 2.6, INK);
    C(c, 60, 49, 2.6, INK);
    mirror(c, () => P(c, 'M36 70 C26 66 26 54 31 48 C32 56 35 60 42 63Z', '#fbf6e6', INK, 2));
    E(c, 50, 66, 14, 10, '#b58a6d', INK);
    E(c, 45, 66, 2.2, 3.2, '#3a2418');
    E(c, 55, 66, 2.2, 3.2, '#3a2418');
  },
  'horn-3'(c) {
    mirror(c, () => P(c, 'M26 42 C10 42 6 26 14 14 C16 26 22 30 32 32Z', '#efe7cf', INK));
    c.beginPath();
    for (let i = 0; i <= 18; i += 1) {
      const a = Math.PI + (i / 18) * Math.PI;
      const r = i % 2 ? 30 : 26;
      c.lineTo(50 + Math.cos(a) * r, 46 + Math.sin(a) * r * 0.95);
    }
    c.lineTo(76, 56);
    c.quadraticCurveTo(50, 70, 24, 56);
    c.closePath();
    c.fillStyle = '#4a3426';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.lineJoin = 'round';
    c.stroke();
    P(c, 'M36 44 L64 44 L60 78 C58 86 42 86 40 78Z', '#7d5c46', INK);
    C(c, 41, 52, 2.4, INK);
    C(c, 59, 52, 2.4, INK);
    E(c, 50, 76, 9, 6, '#2f1f17', INK, 1.6);
    C(c, 46.5, 76, 1.5, '#7d5c46');
    C(c, 53.5, 76, 1.5, '#7d5c46');
    P(c, 'M40 30 L44 36 L48 29 L52 36 L56 29 L60 36', null, '#2f1f17', 2.4);
  },
  'horn-4'(c) {
    mirror(c, () => E(c, 27, 26, 6, 9, '#8f98a3', INK, 2.4, -0.5));
    P(c, 'M28 38 C28 24 72 24 72 38 L67 72 C63 86 37 86 33 72Z', '#98a2ae', INK);
    P(c, 'M34 44 Q50 50 66 44 M36 62 Q50 68 64 62', null, '#6f7884', 2);
    C(c, 37, 52, 2.4, INK);
    C(c, 63, 52, 2.4, INK);
    P(c, 'M45 34 L50 16 L55 34Z', '#efe7cf', INK, 2);
    P(c, 'M40 76 L50 34 L60 76 C56 82 44 82 40 76Z', '#fbf6e6', INK);
    P(c, 'M46 62 L50 44', null, '#d6ccb0', 2);
  },
  'horn-5'(c) {
    mirror(c, () => {
      P(c, 'M26 36 C12 36 10 54 20 60 L30 50Z', '#8f5d3d', INK);
      P(c, 'M38 62 C16 68 8 92 30 94 C24 84 30 74 44 70Z', '#fbf6e6', INK);
    });
    P(c, 'M36 20 L40 8 L45 17 L50 5 L55 17 L60 8 L64 20Z', '#5c3a26', INK, 2);
    E(c, 50, 42, 26, 25, '#8f5d3d', INK);
    P(c, 'M28 36 Q34 30 38 36 Q44 28 50 34 Q56 28 62 36 Q66 30 72 36', null, '#5c3a26', 2.6);
    C(c, 39, 46, 2.4, INK);
    C(c, 61, 46, 2.4, INK);
    P(c, 'M43 52 C40 70 43 84 50 92 C57 84 60 70 57 52Z', '#a2704d', INK);
    P(c, 'M44 62 Q50 65 56 62 M44 70 Q50 73 56 70 M46 78 Q50 81 54 78', null, '#6b4630', 1.8);
  },

  // 기계형 · 포
  'cannon-1'(c) {
    P(c, 'M30 84 L36 68 L64 68 L70 84Z', '#5f6b7c', INK);
    P(c, 'M52 54 L76 24', null, INK, 15);
    P(c, 'M52 54 L76 24', null, '#c9d4e2', 10.5);
    P(c, 'M70 31.5 L78.5 21', null, '#8693a6', 12);
    C(c, 50, 58, 15, '#9fb0c8', INK);
    spin(c, 50, 58, 6, () => P(c, 'M50 49 L57.8 53.5', null, INK, 1.8));
    C(c, 50, 58, 6.5, '#e0b040', INK, 1.8);
    P(c, 'M45.5 58 L54.5 58', null, INK, 2.2);
  },
  'cannon-2'(c) {
    P(c, 'M50 70 L28 90 M50 70 L72 90', null, INK, 5.5);
    P(c, 'M50 70 L28 90 M50 70 L72 90', null, '#8a5c34', 2.6);
    R(c, 45, 26, 10, 52, 3, '#7a5230', INK);
    P(c, 'M18 46 Q50 14 82 46', null, INK, 8.5);
    P(c, 'M18 46 Q50 14 82 46', null, '#b9813f', 4.6);
    P(c, 'M18 46 L50 66 L82 46', null, '#f1ecdf', 1.6);
    P(c, 'M50 66 L50 16', null, '#c9d4e2', 3);
    P(c, 'M44 20 L50 6 L56 20Z', '#c9d4e2', INK, 1.8);
    C(c, 50, 76, 10, '#f1d7b0', INK);
    eyes(c, 46, 54, 76, 2);
    C(c, 50, 64, 2.4, '#e0b040', INK, 1.2);
  },
  'cannon-3'(c) {
    for (const [x, y, r] of [[26, 22, 7], [17, 30, 5], [34, 15, 5]]) C(c, x, y, r, '#eef3f8', '#9fb0c8', 1.6);
    P(c, 'M40 64 L72 28', null, INK, 28);
    P(c, 'M40 64 L72 28', null, '#56616f', 23);
    P(c, 'M67 33.6 L74 25.8', null, '#2a313b', 23);
    P(c, 'M42.5 61 L46 57 M54 48 L57.5 44', null, '#e0b040', 24.5);
    P(c, 'M38 50 L32 36', null, INK, 8);
    P(c, 'M38 50 L32 36', null, '#8693a6', 4.4);
    mirror(c, () => {
      C(c, 30, 78, 12, '#7a5230', INK);
      spin(c, 30, 78, 4, () => P(c, 'M30 68 L30 88', null, '#4a2f1a', 2));
      C(c, 30, 78, 3.4, '#e0b040', INK, 1.4);
    });
  },
  'cannon-4'(c) {
    P(c, 'M22 84 L28 62 L72 62 L78 84Z', '#465263', INK);
    for (const x of [32, 44, 56, 68]) C(c, x, 76, 1.8, '#c9d4e2');
    R(c, 44, 20, 12, 34, 2, '#c9d4e2', INK);
    R(c, 40, 8, 20, 13, 2.5, '#8693a6', INK);
    P(c, 'M44 13 L56 13 M44 17 L56 17', null, INK, 1.6);
    P(c, 'M26 64 A24 22 0 0 1 74 64Z', '#8394a8', INK);
    P(c, 'M34 54 L66 54', null, INK, 5.5);
    P(c, 'M36 54 L64 54', null, '#ff8a5c', 2);
    P(c, 'M30 62 L34 48 M70 62 L66 48', null, '#5c6b7e', 2);
  },
  'cannon-5'(c) {
    glow(c, 50, 20, 22, 'rgba(120,240,255,0.55)');
    mirror(c, () => P(c, 'M30 62 L16 78 L30 74Z', '#ffd45a', INK, 2));
    P(c, 'M26 88 L32 60 L68 60 L74 88Z', grad(c, 26, 60, 74, 88, '#4c5c82', '#2a3350'), INK);
    P(c, 'M34 70 L66 70 M31 80 L69 80', null, '#ffd45a', 2.2);
    mirror(c, () => {
      R(c, 37, 12, 7, 52, 2, '#e4ecf7', INK);
      P(c, 'M37 26 L44 26 M37 38 L44 38 M37 50 L44 50', null, '#59e6ff', 3);
    });
    P(c, 'M46 44 L50 30 L54 44', null, '#59e6ff', 2);
    C(c, 50, 20, 8, '#bff8ff', '#28b8d8', 2);
    P(c, 'M50 6 L52 16 L62 20 L52 24 L50 34 L48 24 L38 20 L48 16Z', '#ffffff');
  },

  // 기계형 · 연사
  'rapid-1'(c) {
    P(c, 'M34 78 L26 34', null, INK, 5.5);
    P(c, 'M34 78 L26 34', null, '#5a4030', 2.6);
    P(c, 'M62 60 L74 60', null, INK, 4.5);
    C(c, 78, 54, 5, null, INK, 5);
    C(c, 78, 66, 5, null, INK, 5);
    C(c, 78, 54, 5, null, '#e0b040', 2.2);
    C(c, 78, 66, 5, null, '#e0b040', 2.2);
    R(c, 42, 74, 7, 14, 2, '#2f3a52', INK, 2);
    R(c, 51, 74, 7, 14, 2, '#2f3a52', INK, 2);
    R(c, 38, 48, 24, 28, 5, '#c4372f', INK);
    P(c, 'M38 54 L62 72 M62 54 L38 72', null, '#f1ecdf', 2.4);
    C(c, 50, 63, 2.6, '#e0b040', INK, 1.2);
    C(c, 50, 37, 12, '#f1d7b0', INK);
    R(c, 40, 10, 20, 18, 3, '#23232f', INK);
    R(c, 37, 25, 26, 5, 2, '#e0b040', INK, 1.6);
    P(c, 'M50 10 L50 4', null, '#c4372f', 3.5);
    eyes(c, 45, 55, 38, 2);
    C(c, 41, 43, 2.2, 'rgba(240,110,110,0.7)');
    C(c, 59, 43, 2.2, 'rgba(240,110,110,0.7)');
  },
  'rapid-2'(c) {
    P(c, 'M64 56 L82 46', null, INK, 8);
    P(c, 'M64 56 L82 46', null, '#8693a6', 4.4);
    P(c, 'M80 47 L92 34', null, INK, 6.5);
    P(c, 'M80 47 L92 34', null, '#3a4250', 3.2);
    R(c, 38, 80, 8, 10, 2, '#5f6b7c', INK, 2);
    R(c, 54, 80, 8, 10, 2, '#5f6b7c', INK, 2);
    R(c, 32, 30, 36, 52, 4, grad(c, 32, 30, 68, 30, '#8f9cab', '#dbe4ee', '#8f9cab'), INK);
    R(c, 32, 54, 36, 12, 0, '#d8402a');
    P(c, 'M32 54 L68 54 M32 66 L68 66 M32 74 L68 74', null, INK, 1.6);
    E(c, 50, 30, 18, 5.5, '#eef3f8', INK);
    P(c, 'M50 30 Q56 20 62 24', null, INK, 2.4);
    C(c, 42, 44, 5, '#ffe24d', INK, 1.8);
    C(c, 58, 44, 5, '#ffe24d', INK, 1.8);
    C(c, 42, 44, 1.8, INK);
    C(c, 58, 44, 1.8, INK);
  },
  'rapid-3'(c) {
    P(c, 'M50 66 L26 90 M50 66 L74 90 M50 66 L50 92', null, INK, 6);
    P(c, 'M50 66 L26 90 M50 66 L74 90 M50 66 L50 92', null, '#6f7b8c', 2.8);
    mirror(c, () => {
      R(c, 36, 10, 9, 42, 2, '#c9d4e2', INK);
      R(c, 34.5, 8, 12, 8, 2, '#5f6b7c', INK, 2);
      P(c, 'M36 30 L45 30 M36 40 L45 40', null, '#8693a6', 1.6);
    });
    R(c, 30, 46, 40, 24, 5, '#7d8a99', INK);
    P(c, 'M34 52 L46 52 M34 58 L46 58', null, '#5f6b7c', 2);
    C(c, 60, 58, 5, '#ff5d5d', INK, 1.8);
    C(c, 58.6, 56.6, 1.6, '#ffd0d0');
    for (const y of [50, 56, 62, 68]) R(c, 72, y, 8, 4, 1.4, '#e0b040', INK, 1.2);
  },
  'rapid-4'(c) {
    P(c, 'M36 92 L42 70 L58 70 L64 92Z', '#465263', INK);
    C(c, 50, 46, 30, '#5c6878', INK);
    C(c, 50, 46, 25, '#3d4756', '#8693a6', 1.6);
    spin(c, 50, 46, 6, () => {
      C(c, 50, 31, 7, '#c9d4e2', INK, 1.8);
      C(c, 50, 31, 3.6, '#11141a');
    });
    C(c, 50, 46, 6, '#e0b040', INK, 1.8);
    P(c, 'M14 30 A40 40 0 0 1 24 16 M86 62 A40 40 0 0 1 76 76', null, '#c9d4e2', 2.4);
  },
  'rapid-5'(c) {
    mirror(c, () => {
      R(c, 9, 12, 5, 34, 1.5, '#c9d4e2', INK, 1.8);
      R(c, 15, 8, 5, 38, 1.5, '#e4ecf7', INK, 1.8);
      R(c, 21, 12, 5, 34, 1.5, '#c9d4e2', INK, 1.8);
      R(c, 8, 40, 19, 14, 3, '#465263', INK);
      C(c, 30, 50, 9, '#8a98ad', INK);
    });
    R(c, 38, 76, 9, 14, 2, '#465263', INK, 2);
    R(c, 53, 76, 9, 14, 2, '#465263', INK, 2);
    P(c, 'M32 46 L68 46 L72 78 L28 78Z', grad(c, 28, 46, 72, 78, '#6f7f9c', '#3f4b66'), INK);
    C(c, 50, 62, 7.5, '#ff9a2e', INK, 1.8);
    C(c, 50, 62, 3.4, '#ffe680');
    R(c, 40, 24, 20, 20, 4, '#8a98ad', INK);
    R(c, 42, 30, 16, 6, 2, '#11141a');
    R(c, 44, 31.5, 12, 3, 1.5, '#ff4d4d');
    P(c, 'M50 24 L50 14', null, INK, 2.4);
    C(c, 50, 12, 2.6, '#ff4d4d', INK, 1.2);
  },

  // 기계형 · 박자
  'tempo-1'(c) {
    P(c, 'M18 44 Q12 54 18 64 M82 44 Q88 54 82 64 M10 40 Q2 54 10 68 M90 40 Q98 54 90 68', null, '#ffe9a8', 2.4);
    P(c, 'M50 34 L50 24', null, INK, 5);
    C(c, 43, 18, 6, null, INK, 5.4);
    C(c, 57, 18, 6, null, INK, 5.4);
    C(c, 43, 18, 6, null, '#c9d4e2', 2.4);
    C(c, 57, 18, 6, null, '#c9d4e2', 2.4);
    C(c, 50, 80, 5.5, '#8a6a20', INK);
    P(c, 'M32 68 C32 46 38 32 50 32 C62 32 68 46 68 68 L74 74 L26 74Z', grad(c, 30, 32, 70, 74, '#ffe08a', '#d39a22'), INK);
    P(c, 'M38 64 C38 50 42 40 48 38', null, '#fff3c4', 3);
    P(c, 'M30 68 L70 68', null, '#9a6f16', 2);
  },
  'tempo-2'(c) {
    R(c, 28, 80, 44, 9, 2.5, '#5a3a22', INK);
    P(c, 'M34 82 L44 14 L56 14 L66 82Z', '#8a5a34', INK);
    P(c, 'M40 76 L46.5 24 L53.5 24 L60 76Z', '#e6c48e', INK, 1.6);
    P(c, 'M46 68 L54 68 M46.5 60 L53.5 60 M47 52 L53 52 M47.5 44 L52.5 44 M48 36 L52 36', null, '#8a5a34', 1.6);
    P(c, 'M50 74 L66 22', null, INK, 4.5);
    P(c, 'M50 74 L66 22', null, '#dfe8f2', 2);
    P(c, 'M56 44 L66 47 L64 54 L54 51Z', '#e0b040', INK, 1.8);
    C(c, 50, 74, 3.4, '#e0b040', INK, 1.4);
    P(c, 'M74 20 Q80 26 78 34 M22 34 Q20 26 26 20', null, '#ffe9a8', 2.2);
  },
  'tempo-3'(c) {
    R(c, 30, 84, 40, 9, 2, '#4a2c18', INK);
    P(c, 'M36 86 L36 28 A14 14 0 0 1 64 28 L64 86Z', '#7a4a2a', INK);
    P(c, 'M44 14 L50 6 L56 14Z', '#e0b040', INK, 1.6);
    C(c, 50, 30, 10.5, '#fbf6e6', INK);
    P(c, 'M50 30 L50 23 M50 30 L55 33', null, INK, 2);
    spin(c, 50, 30, 4, () => C(c, 50, 22, 0.9, INK));
    R(c, 42, 46, 16, 34, 2.5, '#2a190e', INK, 1.8);
    P(c, 'M50 48 L55 68', null, '#e0b040', 2);
    C(c, 55.5, 70, 5, '#e0b040', INK, 1.6);
    P(c, 'M26 52 Q22 60 26 68 M74 52 Q78 60 74 68', null, '#ffe9a8', 2.2);
  },
  'tempo-4'(c) {
    R(c, 34, 36, 32, 54, 2, '#cdbb9c', INK);
    P(c, 'M34 66 L66 66 M34 78 L66 78 M42 66 L42 78 M58 66 L58 78 M50 78 L50 90', null, '#a39174', 1.6);
    P(c, 'M44 90 L44 82 A6 6 0 0 1 56 82 L56 90Z', '#4a2c18', INK, 1.8);
    P(c, 'M28 38 L50 8 L72 38Z', '#3f6fb5', INK);
    P(c, 'M50 8 L50 1 M50 2 L58 5 L50 8', '#ff5d73', INK, 1.8);
    P(c, 'M36 34 L46 20 M64 34 L54 20', null, '#6f9ade', 1.8);
    C(c, 50, 52, 11, '#fbf6e6', INK);
    C(c, 50, 52, 8.4, null, '#e0b040', 1.4);
    P(c, 'M50 52 L50 45.5 M50 52 L45.5 55', null, INK, 2.2);
    C(c, 50, 52, 1.3, INK);
  },
  'tempo-5'(c) {
    glow(c, 50, 50, 46, 'rgba(255,214,90,0.35)');
    C(c, 50, 50, 37, '#1f2a56', INK);
    C(c, 50, 50, 37, null, '#ffd45a', 4.5);
    C(c, 50, 50, 24, '#2c3b78', '#ffd45a', 1.8);
    spin(c, 50, 50, 12, () => P(c, 'M50 16 L50 21', null, '#ffd45a', 2));
    for (const [x, y, r] of [[36, 38, 1.2], [64, 60, 1.2], [42, 62, 1], [60, 40, 1], [50, 34, 0.9]]) C(c, x, y, r, '#ffffff');
    spin(c, 73, 37, 8, () => P(c, 'M73 28 L73 31', null, '#ffb52e', 2));
    C(c, 73, 37, 5.5, '#ffd45a', INK, 1.6);
    C(c, 27, 63, 6.5, '#dfe8f2', INK, 1.6);
    C(c, 30, 61, 5.2, '#1f2a56');
    P(c, 'M50 50 L64 36', null, '#ffd45a', 3);
    P(c, 'M50 50 L38 60', null, '#dfe8f2', 2.4);
    C(c, 50, 50, 4, '#ffd45a', INK, 1.6);
  },
};

// ───── 받침
function platePath(ctx, family, r) {
  ctx.beginPath();
  if (family === 'spirit') ctx.arc(50, 50, r, 0, TAU);
  else if (family === 'beast') ctx.roundRect(50 - r * 0.92, 50 - r * 0.92, r * 1.84, r * 1.84, r * 0.42);
  else {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU - Math.PI / 2;
      ctx.lineTo(50 + Math.cos(a) * r * 1.06, 50 + Math.sin(a) * r * 1.06);
    }
    ctx.closePath();
  }
}

const PLATE = {
  spirit: ['#2c5863', '#16303a'],
  beast: ['#6b4a34', '#38251a'],
  machine: ['#4a566e', '#252c3c'],
};

// 유닛 하나를 (0,0)~(size,size) 에 그린다.
export function drawUnit(ctx, id, size) {
  const unit = UNITS[id];
  if (!unit) return;
  const grade = GRADES[unit.grade];
  ctx.save();
  ctx.scale(size / 100, size / 100);
  if (unit.grade === 4) glow(ctx, 50, 50, 50, 'rgba(255,93,115,0.5)');
  platePath(ctx, unit.family, 43);
  const [top, bottom] = PLATE[unit.family];
  ctx.fillStyle = grad(ctx, 0, 6, 0, 94, top, bottom);
  ctx.fill();
  ctx.save();
  platePath(ctx, unit.family, 43);
  ctx.clip();
  FIGURES[id]?.(ctx);
  ctx.restore();
  platePath(ctx, unit.family, 43);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = grade.color;
  ctx.lineWidth = 4.6;
  ctx.stroke();
  if (unit.grade >= 3) {
    platePath(ctx, unit.family, 39.4);
    ctx.strokeStyle = unit.grade === 4 ? '#ffe9a8' : 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  // 등급 표시: 아래쪽 마름모 1~5개
  const n = unit.grade + 1;
  const gap = 10.5;
  for (let i = 0; i < n; i += 1) {
    const x = 50 + (i - (n - 1) / 2) * gap;
    P(ctx, `M${x} 85.5 L${x + 4.6} 91 L${x} 96.5 L${x - 4.6} 91Z`, grade.color, INK, 1.8);
  }
  ctx.restore();
}

// ───── 적
const ENEMY_TONES = [
  { body: '#8b6fd6', dark: '#4c3a8a', light: '#c3b2f2' },
  { body: '#d6606f', dark: '#8a2f3f', light: '#f2b2bb' },
  { body: '#4fa39b', dark: '#25605b', light: '#a8e0d9' },
];

// 적 하나를 (0,0)~(size,size) 에 그린다. look 은 눈동자가 향하는 쪽([-1..1, -1..1])이다.
export function drawEnemy(ctx, kind, tier, boss, size, look = [1, 0]) {
  const tone = ENEMY_TONES[tier % ENEMY_TONES.length];
  const [lx, ly] = look;
  ctx.save();
  ctx.scale(size / 100, size / 100);
  E(ctx, 50, 88, boss ? 34 : 26, 6, 'rgba(0,0,0,0.28)');
  if (boss) {
    mirror(ctx, () => P(ctx, 'M24 36 C12 30 8 16 14 6 C18 18 24 22 36 26Z', '#efe7cf', INK));
    P(ctx, 'M12 60 C12 32 30 18 50 18 C70 18 88 32 88 60 C88 78 74 88 50 88 C26 88 12 78 12 60Z', tone.dark, INK, 3);
    P(ctx, 'M22 64 C22 44 34 30 50 30 C66 30 78 44 78 64', null, tone.body, 3);
    P(ctx, 'M34 20 L32 4 L41 13 L50 1 L59 13 L68 4 L66 20Z', '#ffc93a', INK, 2.4);
    P(ctx, 'M28 44 L46 52 M72 44 L54 52', null, INK, 4);
    for (const x of [38, 62]) {
      C(ctx, x, 56, 7, '#fff6d8', INK, 2);
      C(ctx, x + lx * 2.4, 56 + ly * 2.4, 3.2, '#c22a3a');
    }
    P(ctx, 'M36 72 L42 68 L46 74 L50 68 L54 74 L58 68 L64 72 L60 80 L40 80Z', '#fff6d8', INK, 2);
  } else if (kind === 'fast') {
    P(ctx, 'M8 46 L22 50 M6 60 L20 60 M10 74 L22 70', null, tone.light, 3);
    P(ctx, 'M22 60 C22 40 40 26 62 30 C78 32 92 46 90 58 C88 74 70 86 50 86 C34 86 22 76 22 60Z', tone.body, INK, 2.6);
    P(ctx, 'M40 32 L30 14 L52 28Z M60 30 L62 12 L74 32Z', tone.dark, INK, 2.4);
    for (const x of [56, 74]) {
      C(ctx, x, 54, 6.5, '#ffffff', INK, 1.8);
      C(ctx, x + lx * 2.2, 54 + ly * 2.2, 3, INK);
    }
    P(ctx, 'M58 70 Q66 74 74 70', null, INK, 2.4);
  } else if (kind === 'armored') {
    P(ctx, 'M18 62 C18 42 32 32 50 32 C68 32 82 42 82 62 C82 78 70 88 50 88 C30 88 18 78 18 62Z', tone.body, INK, 2.6);
    P(ctx, 'M14 54 L22 26 L50 14 L78 26 L86 54 L70 48 L50 56 L30 48Z', '#aab4c4', INK, 2.6);
    P(ctx, 'M50 14 L50 56 M22 26 L30 48 M78 26 L70 48', null, '#6f7b8c', 2);
    for (const [x, y] of [[32, 30], [68, 30], [40, 44], [60, 44]]) C(ctx, x, y, 2, '#5f6b7c');
    for (const x of [38, 62]) {
      C(ctx, x, 66, 6, '#ffffff', INK, 1.8);
      C(ctx, x + lx * 2, 66 + ly * 2, 2.8, INK);
    }
    P(ctx, 'M42 80 L58 80', null, INK, 2.4);
  } else {
    P(ctx, 'M32 30 L28 14 L42 24Z M68 30 L72 14 L58 24Z', tone.dark, INK, 2.4);
    P(ctx, 'M18 58 C18 38 32 24 50 24 C68 24 82 38 82 58 C82 76 70 88 50 88 C30 88 18 76 18 58Z', tone.body, INK, 2.6);
    P(ctx, 'M28 50 C30 38 40 32 50 32', null, tone.light, 3);
    for (const x of [38, 62]) {
      C(ctx, x, 56, 7, '#ffffff', INK, 1.8);
      C(ctx, x + lx * 2.4, 56 + ly * 2.4, 3.2, INK);
    }
    P(ctx, 'M40 74 Q50 68 60 74', null, INK, 2.4);
  }
  ctx.restore();
}

// ───── 캐시. 같은 그림을 같은 크기로 여러 번 그리지 않는다.
const cache = new Map();
function cached(key, size, paint) {
  const px = Math.max(8, Math.round(size));
  const k = `${key}@${px}`;
  let canvas = cache.get(k);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = px;
    canvas.height = px;
    paint(canvas.getContext('2d'), px);
    if (cache.size > 600) cache.clear();
    cache.set(k, canvas);
  }
  return canvas;
}
export const unitImage = (id, size) => cached(`u:${id}`, size, (ctx, px) => drawUnit(ctx, id, px));
export const enemyImage = (kind, tier, boss, size, look) => cached(`e:${kind}:${tier}:${boss ? 1 : 0}:${look[0]},${look[1]}`, size, (ctx, px) => drawEnemy(ctx, kind, tier, boss, px, look));

// 화면에 넣을 캔버스 요소(카드와 도감에 쓴다). 화면 배율에 맞춰 선명하게 그린다.
export function unitCanvas(id, cssSize) {
  const ratio = Math.min(3, window.devicePixelRatio || 1);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(cssSize * ratio);
  canvas.height = canvas.width;
  drawUnit(canvas.getContext('2d'), id, canvas.width);
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}
export function enemyCanvas(kind, tier, boss, cssSize) {
  const ratio = Math.min(3, window.devicePixelRatio || 1);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(cssSize * ratio);
  canvas.height = canvas.width;
  drawEnemy(canvas.getContext('2d'), kind, tier, boss, canvas.width, [0, 0]);
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}
