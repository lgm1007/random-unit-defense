// 길과 자리의 기하. 좌표는 칸 단위이고 칸 (x, y) 의 가운데가 정수 좌표다.
import { COLS, ROWS, PATH_POINTS } from './config.js';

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

export const cellIndex = (x, y) => y * COLS + x;
export const cellX = (i) => i % COLS;
export const cellY = (i) => Math.floor(i / COLS);
export const inGrid = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;

// 길이 지나가는 칸
export const PATH_CELLS = new Set();
for (const s of SEGMENTS) {
  for (let t = 0; t <= s.len; t += 1) {
    const x = s.x0 + s.dx * t;
    const y = s.y0 + s.dy * t;
    if (inGrid(x, y)) PATH_CELLS.add(cellIndex(x, y));
  }
}

// 유닛이 설 수 있는 자리(길이 아닌 칸)
export const SLOTS = [];
for (let i = 0; i < COLS * ROWS; i += 1) if (!PATH_CELLS.has(i)) SLOTS.push(i);
export const isSlot = (i) => Number.isInteger(i) && i >= 0 && i < COLS * ROWS && !PATH_CELLS.has(i);

// 둘레 여덟 칸 가운데 자리인 칸
const NEIGHBORS = new Map();
export function neighbors(slot) {
  let list = NEIGHBORS.get(slot);
  if (!list) {
    list = [];
    const x = cellX(slot);
    const y = cellY(slot);
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (!dx && !dy) continue;
        if (inGrid(x + dx, y + dy) && isSlot(cellIndex(x + dx, y + dy))) list.push(cellIndex(x + dx, y + dy));
      }
    }
    NEIGHBORS.set(slot, list);
  }
  return list;
}

// 자리에서 사거리 안에 들어오는 길의 길이(칸). 전장 안쪽 구간만 센다.
const SAMPLES = [];
for (let d = 0.5; d <= PATH_LENGTH - 0.5; d += 0.1) SAMPLES.push(pathAt(d));
const COVER = new Map();
export function coverage(slot, range) {
  const key = slot * 1000 + Math.round(range * 100);
  let v = COVER.get(key);
  if (v === undefined) {
    const x = cellX(slot);
    const y = cellY(slot);
    const r2 = range * range;
    let n = 0;
    for (const p of SAMPLES) if ((p.x - x) ** 2 + (p.y - y) ** 2 <= r2) n += 1;
    v = n * 0.1;
    COVER.set(key, v);
  }
  return v;
}
