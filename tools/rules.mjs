// 사용자가 정한 규칙이 계산 코드에서 지켜지는지 Node 에서 확인한다.
// 사용: node tools/rules.mjs
import {
  LIVES, ENEMIES_PER_ROUND, FIRST_DRAWS, MERGE_COUNT, TOTAL_ROUNDS, PATH_DIRECTIONS, DRAWS_PER_ROUND, DRAWS_AFTER_BOSS, LANDS, ROADS,
  DRAW_ODDS, BOSS_EVERY, BOSS_LIVES, BOSS_GOLD, RUBY_REWARDS, EPIC_DRAW_COST,
} from '../src/config.js';
import { UNIT_LIST, GRADES, FAMILIES } from '../src/units.js';
import { SEGMENTS, PATH_LENGTH, pathAt, SLOTS, slotX, slotY, slotLand, neighbors } from '../src/path.js';
import { roundSetup, ENEMIES, BOSSES } from '../src/rounds.js';
import * as core from '../src/core.js';

let bad = 0;
function check(name, ok, note = '') {
  if (!ok) bad += 1;
  console.log(`${ok ? '정상' : '확인'}  ${name}${note ? `  (${note})` : ''}`);
}

// 땅: 3 × 3 으로 아홉 곳. 바깥 여덟 곳은 6자리, 가운데는 4자리.
const landBox = (l) => [l.x - 0.5, l.y - 0.5, l.x + l.w - 0.5, l.y + l.h - 0.5];
const names = LANDS.map((l) => l.name).join();
check('땅이 아홉 곳이고 3 × 3 으로 놓인다', LANDS.length === 9 && names === '11시,12시,1시,9시,가운데,3시,7시,6시,5시'
  && [0, 3, 6].every((i) => LANDS[i].y === LANDS[i + 1].y && LANDS[i].y === LANDS[i + 2].y && landBox(LANDS[i])[2] < landBox(LANDS[i + 1])[0] && landBox(LANDS[i + 1])[2] < landBox(LANDS[i + 2])[0])
  && [0, 1, 2].every((i) => landBox(LANDS[i])[3] < landBox(LANDS[i + 3])[1] && landBox(LANDS[i + 3])[3] < landBox(LANDS[i + 6])[1]));
const sizes = LANDS.map((l, i) => SLOTS.filter((s) => slotLand(s) === l).length);
check('바깥 여덟 땅은 6자리, 가운데 땅은 4자리다', sizes.join() === '6,6,6,6,4,6,6,6,6' && SLOTS.length === 52, `자리 ${SLOTS.length}곳`);
check('자리는 모두 제 땅 안에 있고 서로 겹치지 않는다', SLOTS.every((s) => {
  const [x0, y0, x1, y1] = landBox(slotLand(s));
  return slotX(s) > x0 && slotX(s) < x1 && slotY(s) > y0 && slotY(s) < y1;
}) && new Set(SLOTS.map((s) => `${slotX(s)},${slotY(s)}`)).size === SLOTS.length);

// 길: 땅 사이로만 지난다. 화면에서는 y 가 아래로 커진다.
const dirName = (s) => (s.dx > 0 ? '오른쪽' : s.dx < 0 ? '왼쪽' : s.dy < 0 ? '위' : '아래');
const dirs = SEGMENTS.map(dirName);
check('길이 오른쪽, 위, 왼쪽, 위 순서로 꺾인다', dirs.join() === ['오른쪽', '위', '왼쪽', '위'].join() && dirs.join() === PATH_DIRECTIONS.join(), dirs.join(' → '));
let between = true;
for (let d = 0; d <= PATH_LENGTH; d += 0.25) {
  const p = pathAt(d);
  // 길의 가운데 선은 어느 땅에서도 반 칸 넘게 떨어져 있다(길의 너비가 한 칸이다).
  for (const l of LANDS) {
    const [x0, y0, x1, y1] = landBox(l);
    const gap = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(y0 - p.y, 0, p.y - y1));
    if (gap < 0.5 - 1e-9) between = false;
  }
}
check('길은 땅과 땅 사이로만 지난다', between && SEGMENTS.every((s) => (s.dy === 0 ? ROADS.rows.includes(s.y0) : ROADS.cols.includes(s.x0))));

// 구간끼리 겹치거나 가로지르지 않는다: 이웃한 구간은 꺾이는 점 하나만, 나머지는 한 점도 함께 쓰지 않는다.
const points = (s) => {
  const list = [];
  for (let t = 0; t <= s.len * 2; t += 1) list.push(`${s.x0 + (s.dx * t) / 2},${s.y0 + (s.dy * t) / 2}`);
  return list;
};
let clean = true;
for (let i = 0; i < SEGMENTS.length; i += 1) {
  for (let j = i + 1; j < SEGMENTS.length; j += 1) {
    const a = new Set(points(SEGMENTS[i]));
    const shared = points(SEGMENTS[j]).filter((p) => a.has(p)).length;
    if (shared !== (j === i + 1 ? 1 : 0)) clean = false;
  }
}
check('길의 구간이 서로 겹치거나 가로지르지 않는다', clean, `구간 길이 ${SEGMENTS.map((s) => s.len).join(', ')}칸`);

// 향기: 같은 땅의 유닛만 빨라진다
{
  const g = core.createGame(3);
  const put = (id, slot) => g.units.push({ uid: g.units.length + 1, id, slot, cd: 0, haste: 0 });
  put('bloom-1', 24); // 가운데 땅
  put('claw-1', 27); // 가운데 땅
  put('claw-1', 9); // 12시 땅
  core.refreshAura(g);
  check('향기 유닛은 같은 땅에 선 유닛만 빠르게 한다', g.units[1].haste > 0 && g.units[2].haste === 0 && g.units[0].haste === 0 && neighbors(24).length === 3 && neighbors(0).length === 5);
}

// 유닛
check('등급이 일반, 레어, 에픽, 유니크, 레전드 다섯 단계다', GRADES.map((g) => g.name).join() === '일반,레어,에픽,유니크,레전드');
check('계열이 정령형, 동물형, 식물형 세 가지다', FAMILIES.map((f) => f.name).join() === '정령형,동물형,식물형');
check('유닛이 모두 36종이고 이름이 겹치지 않는다', UNIT_LIST.length === 36 && new Set(UNIT_LIST.map((u) => u.name)).size === 36 && new Set(UNIT_LIST.map((u) => u.id)).size === 36);
{
  const per = [3, 2, 2, 2, 3]; // 등급별로 계열마다 있는 종 수
  check('일반과 레전드는 9종(계열마다 3종), 레어, 에픽, 유니크는 6종(계열마다 2종)이다',
    GRADES.every((_, g) => UNIT_LIST.filter((u) => u.grade === g).length === per[g] * 3 && FAMILIES.every((f) => UNIT_LIST.filter((u) => u.grade === g && u.family === f.id).length === per[g])),
    GRADES.map((gr, g) => `${gr.name} ${UNIT_LIST.filter((u) => u.grade === g).length}종`).join(', '));
  const lines = [...new Set(UNIT_LIST.map((u) => u.line))];
  const count = (l) => UNIT_LIST.filter((u) => u.line === l).length;
  check('동물형은 레어, 에픽, 유니크에 발톱 갈래가 없다', count('claw') === 2 && UNIT_LIST.filter((u) => u.line === 'claw').map((u) => u.grade).join() === '0,4' && count('venom') === 5 && count('horn') === 5);
  check('정령형과 식물형의 갈래는 저마다 네 등급에 있다', lines.length === 9 && ['flame', 'frost', 'storm', 'thorn', 'seed', 'bloom'].every((l) => count(l) === 4));
}

// 진행
check(`목숨이 ${LIVES}개다`, LIVES === 5 && core.createGame(1).lives === 5);
const setups = Array.from({ length: TOTAL_ROUNDS }, (_, i) => roundSetup(i + 1));
check('라운드는 50까지 있다', TOTAL_ROUNDS === 50 && roundSetup(50).round === 50 && roundSetup(51).round === 50);
check('라운드마다 적의 생김새와 이름이 다르다', ENEMIES.length === TOTAL_ROUNDS && new Set(setups.map((s) => s.look)).size === TOTAL_ROUNDS && new Set(setups.map((s) => s.name)).size === TOTAL_ROUNDS);
check('적은 생김새 말고는 같고 라운드가 오를수록 체력만 늘어난다', setups.every((s, i) => s.speed === setups[0].speed && s.gold === setups[0].gold && s.interval === setups[0].interval && (i === 0 || s.hp > setups[i - 1].hp)), `체력 ${setups[0].hp} → ${setups[TOTAL_ROUNDS - 1].hp}`);

// 보스
const bossRounds = setups.filter((s) => s.boss).map((s) => s.round);
check('10라운드마다 보스 라운드다', BOSS_EVERY === 10 && bossRounds.join() === '10,20,30,40,50' && BOSSES.length === 5 && new Set(setups.filter((s) => s.boss).map((s) => s.boss.name)).size === 5,
  setups.filter((s) => s.boss).map((s) => `${s.round} ${s.boss.name}`).join(', '));
check('보스 라운드에는 다른 적이 없고 그 밖의 라운드에는 적이 20마리 온다', ENEMIES_PER_ROUND === 20 && setups.every((s) => s.count === (s.boss ? 0 : ENEMIES_PER_ROUND)));
check('보스는 다른 적보다 느리고 체력이 많다', setups.filter((s) => s.boss).every((s) => s.boss.speed < s.speed && s.boss.hp > s.hp),
  `빠르기 ${setups[9].boss.speed.toFixed(2)} / ${setups[9].speed}, 10라운드 체력 ${setups[9].boss.hp} / ${setups[9].hp}`);
{
  const g = core.createGame(20);
  g.round = 10;
  core.startWave(g);
  const events = [];
  for (let i = 0; i < 20000 && g.phase === 'wave'; i += 1) core.step(g, 1 / 3, events);
  const spawned = events.filter((e) => e.type === 'spawn');
  check('보스 라운드에는 보스 1마리만 나온다', spawned.length === 1 && spawned[0].boss === true, `나온 적 ${spawned.length}마리`);
}
{
  const g = core.createGame(21);
  g.round = 10;
  core.startWave(g); // 유닛은 없다
  for (let i = 0; i < 20000 && g.phase === 'wave'; i += 1) core.step(g, 1 / 3);
  check('보스를 놓치면 목숨이 3 깎인다', BOSS_LIVES === 3 && g.lives === LIVES - 3 && g.phase === 'prep' && g.round === 11 && g.last.bossKilled === 0);
  check('보스를 놓쳐도 그 라운드의 루비와 뽑기 5번을 받고 골드 100은 받지 못한다', g.rubies === 1 && g.draws === FIRST_DRAWS + DRAWS_AFTER_BOSS && g.gold === 0, `루비 ${g.rubies}, 뽑기 +${g.draws - FIRST_DRAWS}, 골드 ${g.gold}`);
  const k = core.createGame(22);
  while (core.canDraw(k)) core.drawUnit(k);
  k.round = 10;
  const setup = roundSetup(10);
  const before = k.gold;
  core.startWave(k, { ...setup, boss: { ...setup.boss, hp: 1 } });
  for (let i = 0; i < 20000 && k.phase === 'wave'; i += 1) core.step(k, 1 / 3);
  check('보스를 처치해도 루비와 뽑기는 놓쳤을 때와 같다', k.rubies === 1 && k.draws === DRAWS_AFTER_BOSS && k.lives === LIVES && k.last.bossKilled === 1);
  check('보스를 처치하면 골드 100을 받는다', BOSS_GOLD === 100 && k.gold - before === 100, `골드 +${k.gold - before}`);
}
{
  const got = {};
  for (let r = 1; r <= TOTAL_ROUNDS; r += 1) {
    const setup = roundSetup(r);
    // 유닛 없이 적 없는 라운드를 넘긴 경우와, 보스를 체력 1로 두고 처치한 경우
    const g = core.createGame(23);
    while (core.canDraw(g)) core.drawUnit(g);
    g.round = r;
    core.startWave(g, setup.boss ? { ...setup, boss: { ...setup.boss, hp: 1 } } : { ...setup, count: 0 });
    for (let i = 0; i < 20000 && g.phase === 'wave'; i += 1) core.step(g, 1 / 3);
    if (g.rubies) got[r] = g.rubies;
  }
  check('루비는 10, 15라운드에 1개, 20, 25라운드에 2개, 30, 35라운드에 3개, 40, 45라운드에 4개를 얻는다',
    JSON.stringify(got) === JSON.stringify({ 10: 1, 15: 1, 20: 2, 25: 2, 30: 3, 35: 3, 40: 4, 45: 4 }) && JSON.stringify(RUBY_REWARDS) === JSON.stringify(got), JSON.stringify(got));
  const extra = [];
  for (let r = 1; r < TOTAL_ROUNDS; r += 1) {
    const g = core.createGame(25);
    while (core.canDraw(g)) core.drawUnit(g);
    g.round = r;
    const setup = roundSetup(r);
    core.startWave(g, setup.boss ? { ...setup, boss: { ...setup.boss, hp: 1 } } : { ...setup, count: 0 });
    for (let i = 0; i < 20000 && g.phase === 'wave'; i += 1) core.step(g, 1 / 3);
    if (g.draws !== DRAWS_PER_ROUND) extra.push(`${r}:${g.draws}`);
  }
  check('10, 20, 30, 40라운드 뒤에는 뽑기를 5번 받고 그 밖에는 3번 받는다', DRAWS_AFTER_BOSS === 5 && extra.join() === '10:5,20:5,30:5,40:5', extra.join());
}

const game = core.createGame(42);
check(`첫 라운드에 뽑기가 ${FIRST_DRAWS}번 있다`, FIRST_DRAWS === 5 && game.draws === 5 && game.round === 1);
const drawn = [];
while (core.canDraw(game)) drawn.push(core.defOf(core.drawUnit(game)));
check('첫 라운드에 다섯 번을 뽑는다', drawn.length === 5);
check('여섯 번째는 뽑을 수 없다', core.drawUnit(game) === null);

// 같은 등급 안에서는 9종이 고르게 나온다
const tally = new Map();
const many = core.createGame(7);
many.draws = 12000;
for (let i = 0; i < 12000; i += 1) {
  const u = core.drawUnit(many);
  if (core.defOf(u).grade === 0) tally.set(u.id, (tally.get(u.id) ?? 0) + 1);
  many.units = [];
}
const spread = [...tally.values()];
check('일반이 나올 때는 일반 9종 가운데 무작위다', tally.size === 9 && Math.min(...spread) > 880 && Math.max(...spread) < 1090, `12000번 가운데 일반 9종이 ${Math.min(...spread)}~${Math.max(...spread)}번씩`);
{
  // 판을 새로 시작해 처음 5번만 뽑는 일을 8000판 되풀이한다.
  const grades = [0, 0, 0, 0, 0];
  for (let seed = 0; seed < 8000; seed += 1) {
    const g = core.createGame(90000 + seed);
    for (let i = 0; i < FIRST_DRAWS; i += 1) grades[core.defOf(core.drawUnit(g)).grade] += 1;
  }
  const share = grades.map((n) => n / (8000 * FIRST_DRAWS));
  check('처음 5번의 뽑기에도 같은 확률이 적용된다', Math.abs(share[0] - 0.74) < 0.01 && Math.abs(share[1] - 0.2) < 0.01 && Math.abs(share[2] - 0.05) < 0.005 && Math.abs(share[3] - 0.01) < 0.003 && share[4] === 0,
    `8000판의 처음 5번에 ${share.slice(0, 4).map((v) => `${(v * 100).toFixed(1)}%`).join(', ')}`);
}
// 뽑기 확률
{
  const g = core.createGame(9);
  g.draws = 40000;
  const grades = [0, 0, 0, 0, 0];
  const kinds = new Set();
  for (let i = 0; i < 40000; i += 1) {
    const u = core.drawUnit(g);
    grades[core.defOf(u).grade] += 1;
    kinds.add(u.id);
    g.units = [];
  }
  const share = grades.map((n) => n / 40000);
  check('뽑기는 일반 74%, 레어 20%, 에픽 5%, 유니크 1%로 나온다', DRAW_ODDS.join() === '0.74,0.2,0.05,0.01'
    && Math.abs(share[0] - 0.74) < 0.01 && Math.abs(share[1] - 0.2) < 0.01 && Math.abs(share[2] - 0.05) < 0.005 && Math.abs(share[3] - 0.01) < 0.003 && share[4] === 0 && kinds.size === 27,
  `4만 번에 ${share.slice(0, 4).map((v) => `${(v * 100).toFixed(1)}%`).join(', ')}`);
}
// 에픽 유닛 뽑기
{
  const g = core.createGame(10);
  check('루비가 없으면 에픽 유닛을 뽑을 수 없다', !core.canDrawEpic(g) && core.drawEpic(g) === null);
  g.rubies = 1;
  const u = core.drawEpic(g);
  check('루비 1개로 에픽 유닛 1마리를 뽑는다', EPIC_DRAW_COST === 1 && !!u && core.defOf(u).grade === 2 && g.rubies === 0 && g.draws === FIRST_DRAWS && core.drawEpic(g) === null);
  const seen = new Set();
  for (let seed = 1; seed <= 300; seed += 1) {
    const e = core.createGame(seed);
    e.rubies = 1;
    seen.add(core.drawEpic(e).id);
  }
  check('에픽 유닛 뽑기는 에픽 6종 가운데 무작위다', seen.size === 6 && [...seen].every((id) => id.endsWith('-3')));
}

// 조합: 똑같은 유닛 3마리
const lab = core.createGame(3);
const put = (id) => {
  const free = core.freeSlots(lab);
  lab.units.push({ uid: lab.nextUid, id, slot: free[0], cd: 0, haste: 0 });
  lab.nextUid += 1;
  return lab.units[lab.units.length - 1].uid;
};
const a = put('flame-1');
const b = put('flame-1');
const c = put('flame-1');
const d = put('frost-1');
const e = put('flame-2');
put('frost-1');
check('똑같은 유닛 3마리가 조합 묶음이 된다', core.mergeGroups(lab).length === 1 && core.mergeGroups(lab)[0].uids.length === 3 && core.canMerge(lab, [a, b, c]));
check('등급과 계열이 같아도 다른 유닛이면 조합할 수 없다', !core.canMerge(lab, [a, b, d]));
check('등급이 다르면 조합할 수 없다', !core.canMerge(lab, [a, b, e]));
check(`${MERGE_COUNT}마리가 아니면 조합할 수 없다`, !core.canMerge(lab, [a, b]) && !core.canMerge(lab, [a, a, b]));
const slotB = core.unitById(lab, b).slot;
const made = core.mergeUnits(lab, [a, b, c], b);
check('조합하면 재료 3마리가 사라지고 다음 등급 1마리가 생긴다', !!made && core.defOf(made).grade === 1 && lab.units.length === 4 && ![a, b, c].some((uid) => core.unitById(lab, uid)));
check('조합한 유닛은 고른 유닛이 서 있던 자리에 선다', made.slot === slotB);
{
  const g = core.createGame(4);
  for (const slot of [0, 9, 25, 51]) {
    g.units.push({ uid: g.nextUid, id: 'horn-1', slot, cd: 0, haste: 0 });
    g.nextUid += 1;
  }
  const mates = core.mergeMates(g, 2);
  const res = core.mergeAt(g, 2);
  check('유닛 하나를 고르면 똑같은 유닛 둘이 함께 재료가 되고 그 자리에 새 유닛이 선다', mates.length === 2 && !mates.includes(2) && !!res && res.slot === 9 && core.defOf(res).grade === 1 && g.units.length === 2);
  check('똑같은 유닛이 3마리가 안 되면 조합되지 않는다', core.mergeMates(g, g.units[0].uid) === null && core.mergeAt(g, g.units[0].uid) === null);
}

// 조합 결과는 다음 등급의 유닛 가운데 무작위다
const results = new Set();
for (let seed = 1; seed <= 300; seed += 1) {
  const g = core.createGame(seed);
  for (const id of ['horn-2', 'horn-2', 'horn-2']) {
    g.units.push({ uid: g.nextUid, id, slot: core.freeSlots(g)[0], cd: 0, haste: 0 });
    g.nextUid += 1;
  }
  results.add(core.mergeUnits(g, g.units.map((u) => u.uid)).id);
}
check('레어 3마리의 조합 결과는 에픽 6종 가운데 무작위다', results.size === 6 && [...results].every((id) => id.endsWith('-3')), `씨앗 300개에서 ${results.size}종`);

const top = core.createGame(5);
for (const id of ['flame-5', 'flame-5', 'flame-5']) {
  top.units.push({ uid: top.nextUid, id, slot: core.freeSlots(top)[0], cd: 0, haste: 0 });
  top.nextUid += 1;
}
check('레전드는 조합하지 않는다', core.mergeGroups(top).length === 0 && !core.canMerge(top, top.units.map((u) => u.uid)));

const family = core.createGame(5, { mergeRule: 'family' });
for (const id of ['flame-1', 'frost-1', 'storm-1', 'claw-1']) {
  family.units.push({ uid: family.nextUid, id, slot: core.freeSlots(family)[0], cd: 0, haste: 0 });
  family.nextUid += 1;
}
check("조합 규칙을 'family' 로 바꾸면 같은 등급, 같은 계열 3마리가 묶인다", core.mergeGroups(family).length === 1 && core.canMerge(family, [1, 2, 3]) && !core.canMerge(family, [1, 2, 4]));

// 골드와 강화
const fight = core.createGame(11);
while (core.canDraw(fight)) core.drawUnit(fight);
core.startWave(fight);
for (let i = 0; i < 20000 && fight.phase === 'wave'; i += 1) core.step(fight, 1 / 3);
check('적을 처치하면 골드를 얻는다', fight.gold === fight.totals.kills && fight.gold > 0, `1라운드에서 ${fight.gold}골드`);
check(`라운드가 끝나면 다음 라운드가 되고 뽑기 ${DRAWS_PER_ROUND}번을 받는다`, fight.phase === 'prep' && fight.round === 2 && fight.draws === DRAWS_PER_ROUND);
const unit = fight.units[0];
const fam = core.defOf(unit).family;
const before = core.attackOf(fight, unit);
const gold = fight.gold;
check('골드로 계열을 강화하면 그 계열의 공격력이 오른다', core.upgrade(fight, fam) && core.attackOf(fight, unit) > before && fight.gold < gold);
const others = FAMILIES.filter((f) => f.id !== fam).map((f) => core.boostOf(fight, f.id));
check('다른 계열은 그대로다', others.every((v) => v === 1));

// 게임 오버
const lose = core.createGame(13);
core.startWave(lose); // 유닛 없이 시작
let leaksAtOver = 0;
for (let i = 0; i < 20000 && lose.phase === 'wave'; i += 1) core.step(lose, 1 / 3);
leaksAtOver = lose.totals.leaks;
check('목숨 5개를 모두 잃으면 게임 오버다', lose.phase === 'over' && leaksAtOver === 5 && lose.lives === 0);
check('게임 오버 뒤에는 뽑기도 강화도 되지 않는다', !core.canDraw(lose) && !core.canUpgrade(lose, 'spirit'));
check('새 게임은 1라운드, 목숨 5, 유닛 없음에서 시작한다', (() => {
  const g = core.createGame(14);
  return g.round === 1 && g.lives === 5 && g.units.length === 0 && g.gold === 0;
})());

// 같은 씨앗이면 같은 결과
const run = (seed) => {
  const g = core.createGame(seed);
  while (core.canDraw(g)) core.drawUnit(g);
  core.startWave(g);
  for (let i = 0; i < 20000 && g.phase === 'wave'; i += 1) core.step(g, 1 / 60);
  return JSON.stringify([g.units.map((u) => u.id), g.gold, g.lives, g.time.toFixed(3)]);
};
check('같은 씨앗이면 뽑기와 전투 결과가 같다', run(99) === run(99) && run(99) !== run(100));

// 저장하고 되살리기
fight.rubies = 2;
const saved = core.restore(JSON.parse(JSON.stringify(core.snapshot(fight))));
check('준비 단계의 상태를 저장했다가 되살릴 수 있다', !!saved && saved.rubies === 2 && saved.round === fight.round && saved.gold === fight.gold && saved.units.length === fight.units.length && saved.upgrades[fam] === 1 && saved.rngDraw === fight.rngDraw);

console.log(bad ? `확인할 곳 ${bad}군데` : '모두 정상');
process.exit(bad ? 1 : 0);
