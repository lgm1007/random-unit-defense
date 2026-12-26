// 갈래별 세기를 잰다. 같은 등급의 한 갈래 유닛 여섯으로 적을 하나도 놓치지 않고 막을 수 있는 기준 체력을
// 적 종류별로 재고, 같은 등급 아홉 갈래의 평균에 대한 비율로 보여 준다.
// 박자는 주변을 돕는 갈래라서 "다른 갈래 다섯 + 박자 하나"가 "그 갈래 여섯"에 비해 얼마나 되는지도 함께 잰다.
// 사용: node tools/balance.mjs
import { createGame, startWave, step, refreshAura, bestSlot } from '../src/core.js';
import { arrange } from '../src/bot.js';
import { UNIT_LIST, GRADES, LINE_KEYS } from '../src/units.js';
import { roundSetup } from '../src/rounds.js';
import { SLOTS } from '../src/path.js';

const KIND_ROUND = { normal: 2, fast: 3, armored: 5, boss: 10 };

function board(ids) {
  const state = createGame(77);
  state.draws = 0;
  for (const id of ids) {
    state.units.push({ uid: state.nextUid, id, slot: SLOTS[state.units.length], cd: 0, haste: 0 });
    state.nextUid += 1;
  }
  arrange(state);
  refreshAura(state);
  return state;
}

function leaks(state, round, base, seed) {
  const copy = structuredClone(state);
  copy.rngFight = seed;
  copy.lives = 999;
  startWave(copy, roundSetup(round, base));
  for (let guard = 0; guard < 20000 && copy.phase === 'wave'; guard += 1) step(copy, 1 / 3);
  return copy.last.leaked;
}

function capacity(state, round) {
  // 확률(치명타, 기절)이 있으므로 씨앗 다섯 개 가운데 셋 이상에서 하나도 놓치지 않는 값을 찾는다.
  const ok = (base) => [1, 2, 3, 4, 5].filter((s) => leaks(state, round, base, s * 7919) === 0).length >= 3;
  let lo = 0.5;
  let hi = 1;
  while (ok(hi) && hi < 1e8) {
    lo = hi;
    hi *= 2;
  }
  for (let i = 0; i < 10; i += 1) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

const grades = process.argv.slice(2).map(Number).filter((n) => n >= 0 && n <= 4);
for (const g of grades.length ? grades : [0, 2, 4]) {
  const units = UNIT_LIST.filter((u) => u.grade === g);
  const rows = units.map((u) => ({ u, caps: Object.fromEntries(Object.entries(KIND_ROUND).map(([kind, r]) => [kind, capacity(board(Array(6).fill(u.id)), r)])) }));
  const mean = Object.fromEntries(Object.keys(KIND_ROUND).map((k) => [k, rows.reduce((s, r) => s + r.caps[k], 0) / rows.length]));
  console.log(`\n${GRADES[g].name} 등급, 유닛 여섯 (평균 대비)`);
  console.log(['유닛', '갈래', ...Object.keys(KIND_ROUND), '평균'].join('\t'));
  for (const { u, caps } of rows) {
    const rel = Object.keys(KIND_ROUND).map((k) => caps[k] / mean[k]);
    console.log([u.name, u.line, ...rel.map((v) => v.toFixed(2)), (rel.reduce((a, b) => a + b, 0) / rel.length).toFixed(2)].join('\t'));
  }
  // 혼자서는 약하고 남을 돕는 갈래: 다른 갈래 여섯 가운데 하나를 이 유닛으로 바꿨을 때의 비율
  for (const key of ['tempo', 'frost', 'horn']) {
    const helper = units.find((u) => u.line === key);
    const gains = [];
    for (const u of units) {
      if (u.line === key) continue;
      const six = capacity(board(Array(6).fill(u.id)), 2);
      const mix = capacity(board([...Array(5).fill(u.id), helper.id]), 2);
      gains.push(`${u.line} ${(mix / six).toFixed(2)}`);
    }
    console.log(`다섯 + ${helper.name} 하나 / 여섯: ${gains.join(', ')}`);
  }
}
