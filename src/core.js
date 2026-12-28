// 게임 규칙과 계산. 화면을 전혀 모르고 Node 에서도 그대로 돈다.
// 상태는 숫자와 배열만 든 평범한 객체라서 그대로 저장하고 되살릴 수 있다.
import {
  LIVES, FIRST_DRAWS, DRAWS_PER_ROUND, DRAW_ODDS, MERGE_COUNT, MERGE_RULE, mergeKey, TOTAL_ROUNDS,
  UPGRADE_STEP, UPGRADE_MAX, upgradeCost, TICK, RUBY_ROUNDS, EPIC_DRAW_COST, EPIC_GRADE,
} from './config.js';
import { UNITS, GRADES, FAMILIES, unitsOfGrade } from './units.js';
import { roundSetup } from './rounds.js';
import { next, mixSeed } from './rng.js';
import { pathAt, PATH_LENGTH, SLOTS, isSlot, coverage, neighbors, slotX, slotY } from './path.js';

export function createGame(seed = 1, options = {}) {
  const s = seed >>> 0;
  return {
    seed: s,
    rngDraw: mixSeed(s, 11), // 뽑기와 조합
    rngFight: mixSeed(s, 23), // 치명타와 기절
    mergeRule: options.mergeRule ?? MERGE_RULE,
    round: 1,
    lives: LIVES,
    gold: 0,
    rubies: 0,
    draws: FIRST_DRAWS,
    plainDraws: FIRST_DRAWS, // 남은 뽑기 가운데 일반만 나오는 첫 뽑기의 수
    phase: 'prep', // prep(준비) | wave(전투) | over(게임 오버) | clear(끝까지 막음)
    units: [], // { uid, id, slot, cd, haste }
    nextUid: 1,
    upgrades: Object.fromEntries(FAMILIES.map((f) => [f.id, 0])),
    enemies: [],
    nextEid: 1,
    wave: null, // { setup, toSpawn, bossLeft, timer, leaked, killed, bossKilled }
    last: null, // 직전 라운드의 결과
    time: 0,
    acc: 0,
    totals: { kills: 0, leaks: 0, draws: 0, merges: 0, upgrades: 0, epics: 0 },
  };
}

// ───── 유닛
export const defOf = (unit) => UNITS[unit.id];
export const unitAt = (state, slot) => state.units.find((u) => u.slot === slot) ?? null;
export const unitById = (state, uid) => state.units.find((u) => u.uid === uid) ?? null;
export const boostOf = (state, family) => 1 + UPGRADE_STEP * state.upgrades[family];
export const attackOf = (state, unit) => defOf(unit).atk * boostOf(state, defOf(unit).family);

export function freeSlots(state) {
  const used = new Set(state.units.map((u) => u.slot));
  return SLOTS.filter((s) => !used.has(s));
}

// 향기 유닛과 같은 땅에 선 유닛은 공격이 빨라진다. 여럿이 겹치면 가장 큰 값만 쓴다.
export function refreshAura(state) {
  const bySlot = new Map(state.units.map((u) => [u.slot, u]));
  for (const u of state.units) u.haste = 0;
  for (const u of state.units) {
    const t = defOf(u).trait;
    if (t.kind !== 'aura') continue;
    for (const n of neighbors(u.slot)) {
      const other = bySlot.get(n);
      if (other && other.haste < t.haste) other.haste = t.haste;
    }
  }
}

// 새 유닛이 설 자리. 빈 자리 가운데 그 유닛의 사거리로 길을 가장 길게 덮는 곳을 고른다.
// 향기 유닛은 같은 땅에 센 유닛이 많은 곳을 고른다.
export function bestSlot(state, def, free = freeSlots(state)) {
  if (!free.length) return -1;
  const bySlot = new Map(state.units.map((u) => [u.slot, u]));
  let best = -1;
  let bestScore = -Infinity;
  for (const slot of free) {
    let score = coverage(slot, def.range);
    if (def.trait.kind === 'aura') {
      let around = 0;
      for (const n of neighbors(slot)) {
        const other = bySlot.get(n);
        if (other && defOf(other).trait.kind !== 'aura') around += GRADES[defOf(other).grade].power;
      }
      score = around * 100 + score;
    }
    if (score > bestScore + 1e-9) {
      bestScore = score;
      best = slot;
    }
  }
  return best;
}

function addUnit(state, id, slot) {
  const unit = { uid: state.nextUid, id, slot, cd: 0, haste: 0 };
  state.nextUid += 1;
  state.units.push(unit);
  refreshAura(state);
  return unit;
}

const playing = (state) => state.phase === 'prep' || state.phase === 'wave';

// ───── 뽑기
export const canDraw = (state) => playing(state) && state.draws > 0 && state.units.length < SLOTS.length;

// 첫 뽑기는 일반만 나온다. 라운드가 끝나고 받은 뽑기는 DRAW_ODDS 의 확률로 일반, 레어, 에픽, 유니크가 나온다.
export function drawUnit(state) {
  if (!canDraw(state)) return null;
  let grade = 0;
  if (state.plainDraws > 0) {
    state.plainDraws -= 1;
  } else {
    const roll = next(state, 'rngDraw');
    let sum = 0;
    for (let g = 0; g < DRAW_ODDS.length; g += 1) {
      sum += DRAW_ODDS[g];
      grade = g;
      if (roll < sum) break;
    }
  }
  const pool = unitsOfGrade(grade);
  const def = pool[Math.floor(next(state, 'rngDraw') * pool.length)];
  state.draws -= 1;
  state.totals.draws += 1;
  return addUnit(state, def.id, bestSlot(state, def));
}

// ───── 에픽 유닛 뽑기: 루비 1개로 에픽 유닛 하나를 무작위로 얻는다
export const canDrawEpic = (state) => playing(state) && state.rubies >= EPIC_DRAW_COST && state.units.length < SLOTS.length;

export function drawEpic(state) {
  if (!canDrawEpic(state)) return null;
  const pool = unitsOfGrade(EPIC_GRADE);
  const def = pool[Math.floor(next(state, 'rngDraw') * pool.length)];
  state.rubies -= EPIC_DRAW_COST;
  state.totals.epics += 1;
  return addUnit(state, def.id, bestSlot(state, def));
}

// ───── 조합
// 조합할 수 있는 묶음: mergeKey 가 같은 유닛이 MERGE_COUNT 마리 이상이고 마지막 등급이 아닌 것.
export function mergeGroups(state) {
  const groups = new Map();
  for (const u of state.units) {
    const def = defOf(u);
    if (def.grade >= GRADES.length - 1) continue;
    const key = mergeKey(def, state.mergeRule);
    if (!groups.has(key)) groups.set(key, { key, grade: def.grade, family: def.family, unitId: state.mergeRule === 'same' ? def.id : null, uids: [] });
    groups.get(key).uids.push(u.uid);
  }
  return [...groups.values()]
    .filter((g) => g.uids.length >= MERGE_COUNT)
    .sort((a, b) => b.grade - a.grade || FAMILIES.findIndex((f) => f.id === a.family) - FAMILIES.findIndex((f) => f.id === b.family) || a.key.localeCompare(b.key));
}

export function canMerge(state, uids) {
  if (!playing(state) || !Array.isArray(uids) || uids.length !== MERGE_COUNT || new Set(uids).size !== MERGE_COUNT) return false;
  const units = uids.map((uid) => unitById(state, uid));
  if (units.some((u) => !u)) return false;
  const defs = units.map(defOf);
  if (defs[0].grade >= GRADES.length - 1) return false;
  const key = mergeKey(defs[0], state.mergeRule);
  return defs.every((d) => mergeKey(d, state.mergeRule) === key);
}

// 재료 세 마리를 없애고 다음 등급의 유닛 하나를 무작위로 얻는다.
// 새 유닛은 재료 가운데 at(uid) 이 서 있던 자리에 선다. at 을 주지 않으면 첫 재료의 자리다.
export function mergeUnits(state, uids, at = uids?.[0]) {
  if (!canMerge(state, uids) || !uids.includes(at)) return null;
  const grade = defOf(unitById(state, uids[0])).grade;
  const slot = unitById(state, at).slot;
  state.units = state.units.filter((u) => !uids.includes(u.uid));
  const pool = unitsOfGrade(grade + 1);
  const def = pool[Math.floor(next(state, 'rngDraw') * pool.length)];
  state.totals.merges += 1;
  return addUnit(state, def.id, slot);
}

// uid 유닛을 조합할 때 함께 재료가 될 두 마리. 길을 가장 적게 덮는 자리의 유닛부터 고른다. 조합할 수 없으면 null.
export function mergeMates(state, uid) {
  const unit = unitById(state, uid);
  if (!unit || !playing(state)) return null;
  const def = defOf(unit);
  if (def.grade >= GRADES.length - 1) return null;
  const key = mergeKey(def, state.mergeRule);
  const others = state.units
    .filter((u) => u.uid !== uid && mergeKey(defOf(u), state.mergeRule) === key)
    .sort((a, b) => coverage(a.slot, defOf(a).range) - coverage(b.slot, defOf(b).range) || a.uid - b.uid);
  return others.length >= MERGE_COUNT - 1 ? others.slice(0, MERGE_COUNT - 1).map((u) => u.uid) : null;
}

// uid 유닛의 자리에서 조합한다.
export function mergeAt(state, uid) {
  const mates = mergeMates(state, uid);
  return mates ? mergeUnits(state, [uid, ...mates], uid) : null;
}

// ───── 계열 강화
export const upgradeCostOf = (state, family) => upgradeCost(state.upgrades[family]);
export const canUpgrade = (state, family) => playing(state) && family in state.upgrades && state.upgrades[family] < UPGRADE_MAX && state.gold >= upgradeCostOf(state, family);

export function upgrade(state, family) {
  if (!canUpgrade(state, family)) return false;
  state.gold -= upgradeCostOf(state, family);
  state.upgrades[family] += 1;
  state.totals.upgrades += 1;
  return true;
}

// ───── 자리 옮기기. 다른 유닛이 있으면 서로 바꾼다.
export function moveUnit(state, uid, slot) {
  const unit = unitById(state, uid);
  if (!unit || !playing(state) || !isSlot(slot) || unit.slot === slot) return false;
  const other = unitAt(state, slot);
  if (other) other.slot = unit.slot;
  unit.slot = slot;
  refreshAura(state);
  return true;
}

// ───── 라운드
// setup 을 따로 주면 그 구성으로 싸운다(균형을 잴 때만 쓴다).
export function startWave(state, setup = roundSetup(state.round)) {
  if (state.phase !== 'prep') return false;
  state.wave = { setup, toSpawn: setup.count, bossLeft: setup.boss ? 1 : 0, timer: 0.4, leaked: 0, killed: 0, bossKilled: 0 };
  state.enemies = [];
  state.phase = 'wave';
  state.acc = 0;
  for (const u of state.units) u.cd = 0;
  return true;
}

// 보스 라운드에는 setup.count 가 0 이라 보스만 나온다.
function spawn(state, events, boss = null) {
  const w = state.wave;
  const s = w.setup;
  const e = {
    eid: state.nextEid,
    look: boss ? boss.look : s.look,
    hp: boss ? boss.hp : s.hp,
    maxHp: boss ? boss.hp : s.hp,
    speed: boss ? boss.speed : s.speed,
    gold: boss ? boss.gold : s.gold,
    boss: !!boss,
    cost: boss ? boss.lives : 1, // 길 끝을 통과하면 깎이는 목숨
    dist: 0,
    slow: 0,
    slowT: 0,
    poison: 0,
    poisonT: 0,
    stunT: 0,
    immune: 0,
    x: 0,
    y: 0,
    dx: 1,
    dy: 0,
  };
  state.nextEid += 1;
  pathAt(0, e);
  state.enemies.push(e);
  if (boss) w.bossLeft -= 1;
  else w.toSpawn -= 1;
  events?.push({ type: 'spawn', eid: e.eid, boss: e.boss, round: state.round });
}

function slowDown(e, amount, duration) {
  e.slow = e.slowT > 0 ? Math.max(e.slow, amount) : amount; // 겹치지 않고 가장 큰 값만 쓴다
  e.slowT = Math.max(e.slowT, duration);
}

// 사거리 안에서 가장 앞선 적. 중독과 감속은 아직 걸리지 않은 적을 먼저 노린다.
function pickTarget(state, unit, def) {
  const x = slotX(unit.slot);
  const y = slotY(unit.slot);
  const r2 = def.range * def.range;
  const kind = def.trait.kind;
  let best = null;
  let bestScore = -Infinity;
  for (const e of state.enemies) {
    if (e.hp <= 0 || e.dist < 0.4) continue;
    const d2 = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d2 > r2) continue;
    let score = e.dist;
    if (kind === 'poison' && e.poisonT > 0.3) score -= 1000;
    if (kind === 'slow' && e.slowT > 0.3) score -= 1000;
    if (score > bestScore) {
      bestScore = score;
      best = e;
    }
  }
  return best;
}

function fire(state, unit, def, target, events) {
  const boost = boostOf(state, def.family);
  const t = def.trait;
  let dmg = def.atk * boost;
  let crit = false;
  if (t.kind === 'crit' && next(state, 'rngFight') < t.chance) {
    dmg *= t.times;
    crit = true;
  }
  target.hp -= dmg;
  const ux = slotX(unit.slot);
  const uy = slotY(unit.slot);
  const shot = events ? { type: 'shot', uid: unit.uid, line: def.line, grade: def.grade, x0: ux, y0: uy, x1: target.x, y1: target.y, crit, dealt: dmg } : null;
  if (t.kind === 'splash') {
    const r2 = t.radius * t.radius;
    for (const e of state.enemies) {
      if (e === target || e.hp <= 0 || e.dist < 0.4) continue;
      if ((e.x - target.x) ** 2 + (e.y - target.y) ** 2 <= r2) e.hp -= dmg * t.ratio;
    }
    if (shot) shot.radius = t.radius;
  } else if (t.kind === 'pierce') {
    // 탄이 유닛에서 대상 쪽으로 사거리 끝까지 곧게 나아가며 닿는 적을 모두 맞힌다.
    const d = Math.hypot(target.x - ux, target.y - uy) || 1;
    const dx = (target.x - ux) / d;
    const dy = (target.y - uy) / d;
    for (const e of state.enemies) {
      if (e === target || e.hp <= 0 || e.dist < 0.4) continue;
      const along = (e.x - ux) * dx + (e.y - uy) * dy;
      if (along <= 0 || along > def.range) continue;
      const across = Math.abs((e.x - ux) * dy - (e.y - uy) * dx);
      if (across <= t.width) e.hp -= dmg;
    }
    if (shot) {
      shot.x1 = ux + dx * def.range;
      shot.y1 = uy + dy * def.range;
    }
  } else if (t.kind === 'slow') {
    slowDown(target, t.slow, t.duration);
    if (t.radius > 0) {
      const r2 = t.radius * t.radius;
      for (const e of state.enemies) {
        if (e === target || e.hp <= 0) continue;
        if ((e.x - target.x) ** 2 + (e.y - target.y) ** 2 <= r2) slowDown(e, t.slow, t.duration);
      }
      if (shot) shot.radius = t.radius;
    }
  } else if (t.kind === 'chain') {
    const hit = new Set([target]);
    const points = [[target.x, target.y]];
    let from = target;
    let d = dmg;
    const r2 = t.reach * t.reach;
    for (let j = 0; j < t.jumps; j += 1) {
      let nearest = null;
      let nd = r2;
      for (const e of state.enemies) {
        if (hit.has(e) || e.hp <= 0 || e.dist < 0.4) continue;
        const d2 = (e.x - from.x) ** 2 + (e.y - from.y) ** 2;
        if (d2 <= nd) {
          nd = d2;
          nearest = e;
        }
      }
      if (!nearest) break;
      d *= t.falloff;
      nearest.hp -= d;
      hit.add(nearest);
      points.push([nearest.x, nearest.y]);
      from = nearest;
    }
    if (shot) shot.points = points;
  } else if (t.kind === 'poison') {
    target.poison = Math.max(target.poison, t.dps * boost);
    target.poisonT = t.duration;
  } else if (t.kind === 'stun') {
    if (target.immune <= 0 && next(state, 'rngFight') < t.chance) {
      target.stunT = t.duration;
      target.immune = t.duration + 1; // 풀린 뒤 1초 동안은 다시 멈추지 않는다
      if (shot) shot.stun = true;
    }
  }
  if (shot) events.push(shot);
}

function endWave(state, events) {
  const w = state.wave;
  state.last = { round: state.round, leaked: w.leaked, killed: w.killed, bossKilled: w.bossKilled };
  state.wave = null;
  state.enemies = [];
  for (const u of state.units) u.cd = 0;
  if (RUBY_ROUNDS.includes(state.round)) {
    state.rubies += 1;
    events?.push({ type: 'ruby', from: 'round', round: state.round, rubies: state.rubies });
  }
  if (state.round >= TOTAL_ROUNDS) {
    state.phase = 'clear';
    events?.push({ type: 'clear' });
    return;
  }
  state.round += 1;
  state.draws += DRAWS_PER_ROUND;
  state.phase = 'prep';
  events?.push({ type: 'round', round: state.round });
}

function tick(state, events) {
  const dt = TICK;
  const w = state.wave;
  state.time += dt;

  if (w.toSpawn > 0) {
    w.timer -= dt;
    while (w.timer <= 0 && w.toSpawn > 0) {
      spawn(state, events);
      w.timer += w.setup.interval;
    }
  } else if (w.bossLeft > 0) {
    w.timer -= dt;
    if (w.timer <= 0) spawn(state, events, w.setup.boss);
  }

  for (const e of state.enemies) {
    if (e.poisonT > 0) {
      e.hp -= e.poison * dt;
      e.poisonT -= dt;
      if (e.poisonT <= 0) e.poison = 0;
    }
    if (e.immune > 0) e.immune -= dt;
    if (e.stunT > 0) e.stunT -= dt;
    else e.dist += e.speed * (e.slowT > 0 ? 1 - e.slow : 1) * dt;
    if (e.slowT > 0) {
      e.slowT -= dt;
      if (e.slowT <= 0) e.slow = 0;
    }
    pathAt(e.dist, e);
  }

  for (const u of state.units) {
    if (u.cd > 0) u.cd -= dt * (1 + u.haste);
    if (u.cd > 0) continue;
    const def = UNITS[u.id];
    const target = pickTarget(state, u, def);
    if (!target) {
      u.cd = 0;
      continue;
    }
    fire(state, u, def, target, events);
    u.cd += def.interval;
  }

  let changed = false;
  for (const e of state.enemies) {
    if (e.hp <= 0) {
      e.gone = true;
      changed = true;
      state.gold += e.gold;
      w.killed += 1;
      state.totals.kills += 1;
      events?.push({ type: 'kill', eid: e.eid, x: e.x, y: e.y, gold: e.gold, boss: e.boss, round: state.round });
      if (e.boss) {
        w.bossKilled += 1;
        state.rubies += 1;
        events?.push({ type: 'ruby', from: 'boss', round: state.round, rubies: state.rubies });
      }
    } else if (e.dist >= PATH_LENGTH) {
      e.gone = true;
      changed = true;
      state.lives -= e.cost;
      w.leaked += 1;
      state.totals.leaks += 1;
      events?.push({ type: 'leak', eid: e.eid, lives: Math.max(0, state.lives), boss: e.boss, cost: e.cost });
    }
  }
  if (changed) state.enemies = state.enemies.filter((e) => !e.gone);

  if (state.lives <= 0) {
    state.lives = 0;
    state.last = { round: state.round, leaked: w.leaked, killed: w.killed, bossKilled: w.bossKilled };
    state.phase = 'over';
    events?.push({ type: 'over', round: state.round });
    return;
  }
  if (w.toSpawn === 0 && w.bossLeft === 0 && state.enemies.length === 0) endWave(state, events);
}

// 시간을 dt 초만큼 나아가게 한다. 전투 중일 때만 나아가고, 늘 같은 크기(TICK)로 쪼개 계산한다.
export function step(state, dt, events) {
  if (state.phase !== 'wave') {
    state.acc = 0;
    return;
  }
  state.acc += dt;
  while (state.acc >= TICK - 1e-9 && state.phase === 'wave') {
    state.acc -= TICK;
    tick(state, events);
  }
  if (state.phase !== 'wave') state.acc = 0;
}

// ───── 저장과 되살리기(준비 단계의 상태만 다룬다)
export function snapshot(state) {
  return {
    v: 2,
    seed: state.seed,
    rngDraw: state.rngDraw,
    rngFight: state.rngFight,
    round: state.round,
    lives: state.lives,
    gold: state.gold,
    rubies: state.rubies,
    draws: state.draws,
    plainDraws: state.plainDraws,
    units: state.units.map((u) => [u.id, u.slot]),
    upgrades: { ...state.upgrades },
    totals: { ...state.totals },
  };
}

export function restore(data) {
  if (!data || data.v !== 2) return null;
  const state = createGame(data.seed); // 조합 규칙은 저장하지 않고 늘 지금 설정을 따른다
  const int = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : null);
  const round = int(data.round, 1, TOTAL_ROUNDS);
  const lives = int(data.lives, 1, LIVES);
  const gold = int(data.gold, 0, 1e9);
  const draws = int(data.draws, 0, 1e6);
  const rubies = int(data.rubies, 0, 1e6);
  const plainDraws = int(data.plainDraws, 0, FIRST_DRAWS);
  if (round === null || lives === null || gold === null || draws === null || rubies === null || plainDraws === null || !Array.isArray(data.units)) return null;
  Object.assign(state, { round, lives, gold, draws, rubies, plainDraws: Math.min(plainDraws, draws), rngDraw: data.rngDraw >>> 0, rngFight: data.rngFight >>> 0 });
  const used = new Set();
  for (const item of data.units) {
    const [id, slot] = Array.isArray(item) ? item : [];
    if (!UNITS[id] || !isSlot(slot) || used.has(slot)) return null;
    used.add(slot);
    state.units.push({ uid: state.nextUid, id, slot, cd: 0, haste: 0 });
    state.nextUid += 1;
  }
  for (const f of FAMILIES) state.upgrades[f.id] = int(data.upgrades?.[f.id], 0, UPGRADE_MAX) ?? 0;
  for (const key of Object.keys(state.totals)) state.totals[key] = int(data.totals?.[key], 0, 1e9) ?? 0;
  refreshAura(state);
  return state;
}
