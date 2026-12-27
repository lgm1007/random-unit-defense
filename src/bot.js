// 정해진 규칙대로 조작하는 프로그램. 난이도를 잴 때(tools/sim.mjs)와 시연할 때(API 의 auto) 쓴다.
import { GRADES, FAMILIES } from './units.js';
import {
  canDraw, drawUnit, canDrawEpic, drawEpic, mergeGroups, mergeAt, canUpgrade, upgrade, upgradeCostOf, defOf, bestSlot, refreshAura, startWave, step,
} from './core.js';
import { SLOTS, coverage } from './path.js';
import { next } from './rng.js';

// 방식마다 하는 일이 다르다. 넷의 차이가 조합, 강화, 자리의 몫이다.
export const POLICIES = {
  draw: { name: '뽑기만', merge: false, upgrade: false, arrange: false },
  merge: { name: '뽑기와 조합', merge: true, upgrade: false, arrange: false },
  upgrade: { name: '뽑기와 강화', merge: false, upgrade: true, arrange: false },
  both: { name: '조합과 강화', merge: true, upgrade: true, arrange: false },
  full: { name: '조합, 강화, 자리 정리', merge: true, upgrade: true, arrange: true },
  scatter: { name: '조합과 강화, 자리는 아무 데나', merge: true, upgrade: true, arrange: false, scatter: true },
};

const powerOf = (unit) => GRADES[defOf(unit).grade].power;

// 센 유닛부터 좋은 자리에 다시 세운다. 향기 유닛은 마지막에 센 유닛 곁으로 보낸다.
export function arrange(state) {
  const order = [...state.units].sort((a, b) => {
    const aa = defOf(a).trait.kind === 'aura' ? 1 : 0;
    const ba = defOf(b).trait.kind === 'aura' ? 1 : 0;
    return aa - ba || powerOf(b) - powerOf(a) || a.uid - b.uid;
  });
  const free = new Set(SLOTS);
  state.units = [];
  for (const unit of order) {
    const slot = bestSlot(state, defOf(unit), [...free]);
    unit.slot = slot;
    free.delete(slot);
    state.units.push(unit);
  }
  refreshAura(state);
}

// 모든 유닛을 아무 자리에나 세운다(자리가 얼마나 중요한지 재는 데 쓴다).
function scatter(state) {
  const free = [...SLOTS];
  for (const unit of state.units) {
    const i = Math.floor(next(state, 'rngDraw') * free.length);
    unit.slot = free[i];
    free.splice(i, 1);
  }
  refreshAura(state);
}

// 가진 유닛의 세기가 가장 큰 계열부터 강화한다. 가장 이득인 강화를 살 수 없으면 골드를 모은다.
function spend(state) {
  for (let guard = 0; guard < 100; guard += 1) {
    const share = Object.fromEntries(FAMILIES.map((f) => [f.id, 0]));
    for (const u of state.units) share[defOf(u).family] += powerOf(u);
    let best = null;
    let bestValue = 0;
    for (const f of FAMILIES) {
      const value = share[f.id] / upgradeCostOf(state, f.id);
      if (value > bestValue) {
        bestValue = value;
        best = f.id;
      }
    }
    if (!best || !canUpgrade(state, best)) return;
    upgrade(state, best);
  }
}

// 준비 단계에서 할 일을 한다.
export function prepare(state, policy = 'full') {
  const p = POLICIES[policy] ?? POLICIES.full;
  for (let guard = 0; guard < 500; guard += 1) {
    let acted = false;
    while (canDraw(state)) {
      drawUnit(state);
      acted = true;
    }
    while (canDrawEpic(state)) {
      drawEpic(state); // 루비가 생기는 대로 에픽 유닛을 뽑는다
      acted = true;
    }
    if (p.merge) {
      for (let groups = mergeGroups(state); groups.length; groups = mergeGroups(state)) {
        const g = groups[groups.length - 1]; // 낮은 등급부터
        // 같은 유닛 가운데 길을 가장 길게 덮는 자리에서 조합한다.
        const byUid = new Map(state.units.map((u) => [u.uid, u]));
        const cover = (uid) => coverage(byUid.get(uid).slot, defOf(byUid.get(uid)).range);
        const at = g.uids.reduce((best, uid) => (cover(uid) > cover(best) ? uid : best), g.uids[0]);
        mergeAt(state, at);
        acted = true;
      }
    }
    if (!acted) break;
  }
  if (p.upgrade) spend(state);
  if (p.arrange) arrange(state);
  if (p.scatter) scatter(state);
}

// 라운드 하나를 끝까지 계산한다.
export function playRound(state, policy = 'full') {
  if (state.phase !== 'prep') return;
  prepare(state, policy);
  startWave(state);
  for (let guard = 0; guard < 20000 && state.phase === 'wave'; guard += 1) step(state, 1 / 3);
}

// 게임 하나를 끝까지 계산하고 도달한 라운드를 돌려준다.
export function playGame(state, policy = 'full') {
  while (state.phase === 'prep') playRound(state, policy);
  return { round: state.round, clear: state.phase === 'clear', lives: state.lives };
}
