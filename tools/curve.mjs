// 방식마다 라운드별로 "적을 하나도 놓치지 않고 막을 수 있는 기준 체력"을 잰다. 체력 곡선을 정할 때 쓴다.
// 목숨이 줄지 않는다고 보고 끝까지 진행하면서, 라운드마다 상태를 복사해 기준 체력을 바꿔 가며 싸워 본다.
// 사용: node tools/curve.mjs [판 수=30] [--merge=family|same] [--leak=0]
import { createGame, startWave, step } from '../src/core.js';
import { POLICIES, prepare } from '../src/bot.js';
import { TOTAL_ROUNDS, LIVES } from '../src/config.js';
import { roundSetup, baseHp } from '../src/rounds.js';

const args = process.argv.slice(2);
const games = Number(args.find((a) => /^\d+$/.test(a)) ?? 30);
const mergeRule = (args.find((a) => a.startsWith('--merge=')) ?? '').split('=')[1] || undefined;
const allow = Number((args.find((a) => a.startsWith('--leak=')) ?? '').split('=')[1] ?? 0);
const only = (args.find((a) => a.startsWith('--policy=')) ?? '').split('=')[1];

function leaksAt(state, round, base) {
  const copy = structuredClone(state);
  copy.lives = 999;
  startWave(copy, roundSetup(round, base));
  for (let guard = 0; guard < 20000 && copy.phase === 'wave'; guard += 1) step(copy, 1 / 3);
  return copy.last.leaked;
}

function capacity(state, round) {
  let lo = 1;
  let hi = 2;
  while (leaksAt(state, round, hi) <= allow && hi < 1e7) {
    lo = hi;
    hi *= 2;
  }
  for (let i = 0; i < 12; i += 1) {
    const mid = (lo + hi) / 2;
    if (leaksAt(state, round, mid) <= allow) lo = mid;
    else hi = mid;
  }
  return lo;
}

const q = (list, p) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * p))];
console.log(`판 수 ${games}, 조합 규칙 ${mergeRule ?? '기본'}, 허용 통과 수 ${allow}`);
const table = {};
for (const key of Object.keys(POLICIES)) {
  if (only && only !== key) continue;
  const caps = Array.from({ length: TOTAL_ROUNDS + 1 }, () => []);
  for (let i = 0; i < games; i += 1) {
    const state = createGame(5000 + i, { mergeRule });
    while (state.phase === 'prep') {
      const r = state.round;
      prepare(state, key);
      caps[r].push(capacity(state, r));
      // 실제 진행은 아주 약한 적으로 넘겨 골드만 받는다.
      state.lives = LIVES;
      startWave(state, roundSetup(r, 1));
      for (let guard = 0; guard < 20000 && state.phase === 'wave'; guard += 1) step(state, 1 / 3);
    }
  }
  table[key] = caps;
}
console.log(['라운드', '지금 체력', ...Object.keys(table).flatMap((k) => [`${k} 10%`, `${k} 중간`, `${k} 90%`])].join('\t'));
for (let r = 1; r <= TOTAL_ROUNDS; r += 1) {
  const row = [r, Math.round(baseHp(r))];
  for (const caps of Object.values(table)) row.push(Math.round(q(caps[r], 0.1)), Math.round(q(caps[r], 0.5)), Math.round(q(caps[r], 0.9)));
  console.log(row.join('\t'));
}
