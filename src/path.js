// 길과 자리의 기하. 좌표는 칸 단위이고 칸의 가운데가 정수 좌표다(가운데 땅의 자리만 가로로 반 칸 어긋난다).
import { PATH_POINTS, LANDS } from './config.js';

export const SEGMENTS = [];
{
  let start = 0;
  for (let i = 0; i < PATH_POINTS.length - 1; i += 1) {
    const [x0, y0] = PATH_POINTS[i];
    const [x1, y1] = PATH_POINTS[i + 1];
    const len = Math.abs(x1 - x0) + Math.abs(y1 - y0);
    SEGMENTS.push({ x0, y0, x1, y1, len, start, dx: Math.sign(x1 - x0), dy: Math.sign(y1 - y0) });
    start += len;
  }
}
export const PATH_LENGTH = SEGMENTS.reduce((sum, s) => sum + s.len, 0);

// 길을 따라 dist 만큼 간 곳. out 에 x, y, dx, dy 를 채워 돌려준다.
export function pathAt(dist, out = {}) {
  const d = Math.max(0, Math.min(PATH_LENGTH, dist));
  let seg = SEGMENTS[SEGMENTS.length - 1];
  for (const s of SEGMENTS) {
    if (d <= s.start + s.len) {
      seg = s;
      break;
    }
  }
  const t = d - seg.start;
  out.x = seg.x0 + seg.dx * t;
  out.y = seg.y0 + seg.dy * t;
  out.dx = seg.dx;
  out.dy = seg.dy;
  return out;
}

// 자리: 땅마다 왼쪽 위부터 오른쪽으로, 위에서 아래로 번호를 매긴다.
const PLACES = [];
LANDS.forEach((land, index) => {
  for (let row = 0; row < land.h; row += 1) {
    for (let col = 0; col < land.w; col += 1) PLACES.push({ x: land.x + col, y: land.y + row, land: index, col, row });
  }
});
export const SLOTS = PLACES.map((_, i) => i);
export const isSlot = (i) => Number.isInteger(i) && i >= 0 && i < PLACES.length;
export const slotX = (i) => PLACES[i].x;
export const slotY = (i) => PLACES[i].y;
export const slotPlace = (i) => PLACES[i];
export const slotLand = (i) => LANDS[PLACES[i].land];
// 위쪽 자리부터, 같은 줄에서는 왼쪽부터
export const bySlotOrder = (a, b) => PLACES[a].y - PLACES[b].y || PLACES[a].x - PLACES[b].x;

// 같은 땅의 다른 자리
const NEIGHBORS = SLOTS.map((s) => SLOTS.filter((o) => o !== s && PLACES[o].land === PLACES[s].land));
export const neighbors = (slot) => NEIGHBORS[slot];

// 자리에서 사거리 안에 들어오는 길의 길이(칸). 전장 안쪽 구간만 센다.
const SAMPLES = [];
for (let d = 0.7; d <= PATH_LENGTH - 0.5; d += 0.1) SAMPLES.push(pathAt(d));
const COVER = new Map();
export function coverage(slot, range) {
  const key = slot * 1000 + Math.round(range * 100);
  let v = COVER.get(key);
  if (v === undefined) {
    const x = slotX(slot);
    const y = slotY(slot);
    const r2 = range * range;
    let n = 0;
    for (const p of SAMPLES) if ((p.x - x) ** 2 + (p.y - y) ** 2 <= r2) n += 1;
    v = n * 0.1;
    COVER.set(key, v);
  }
  return v;
}
