// README 에 넣는 표를 만든다. 유닛 표, 방식별 도달 라운드 표, 라운드 표.
// 사용: node tools/tables.mjs [판 수=1000] [--merge=family|same]
import { createGame, defOf } from '../src/core.js';
import { POLICIES, playRound } from '../src/bot.js';
import { TOTAL_ROUNDS, UPGRADE_STEP, upgradeCost } from '../src/config.js';
import { UNIT_LIST, GRADES, FAMILIES, TRAIT_NAMES } from '../src/units.js';
import { roundSetup } from '../src/rounds.js';

const args = process.argv.slice(2);
const games = Number(args.find((a) => /^\d+$/.test(a)) ?? 1000);
const mergeRule = (args.find((a) => a.startsWith('--merge=')) ?? '').split('=')[1] || undefined;
const pct = (v) => `${Math.round(v * 100)}%`;
const familyName = (id) => FAMILIES.find((f) => f.id === id).name;

console.log('## 유닛 표\n');
console.log('| 등급 | 계열 | 갈래 | 유닛 | 공격력 | 간격 | 사거리 | 특성 |');
console.log('| --- | --- | --- | --- | ---: | ---: | ---: | --- |');
for (const u of UNIT_LIST) {
  console.log(`| ${GRADES[u.grade].name} | ${familyName(u.family)} | ${u.lineName} | ${u.name} | ${u.atk} | ${u.interval}초 | ${u.range}칸 | **${TRAIT_NAMES[u.trait.kind]}** ${u.desc} |`);
}

console.log('\n## 계열 강화 값\n');
console.log('| 단계 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |');
console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
console.log(`| 값(골드) | ${Array.from({ length: 10 }, (_, i) => upgradeCost(i)).join(' | ')} |`);
console.log(`| 공격력 | ${Array.from({ length: 10 }, (_, i) => `+${Math.round((i + 1) * UPGRADE_STEP * 100)}%`).join(' | ')} |`);

// 방식별로 여러 판을 돌린다.
const quantile = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
const passed = {}; // 방식 → 라운드별로 그 라운드를 넘긴 판 수
const summary = [];
const firstSeen = GRADES.map(() => []); // "조합과 강화"에서 등급이 처음 나온 라운드
const topGrade = GRADES.map(() => 0); // "조합과 강화"에서 판이 끝날 때까지 나온 가장 높은 등급
const bossMet = {}; // "조합과 강화"에서 라운드 → 보스를 만난 판 수
const bossDown = {}; // 그 가운데 처치한 판 수
const LATE = 35; // 이 라운드까지 나온 가장 높은 등급으로 판을 나눈다
const byTop = {}; // 방식 → 등급별 [판 수, 30라운드를 넘긴 판, 35라운드, 40라운드]
for (const key of Object.keys(POLICIES)) {
  passed[key] = Array(TOTAL_ROUNDS + 2).fill(0);
  const ends = [];
  byTop[key] = GRADES.map(() => [0, 0, 0, 0]);
  let clears = 0;
  let merges = 0;
  for (let i = 0; i < games; i += 1) {
    const state = createGame(20000 + i, { mergeRule });
    const seen = GRADES.map(() => null);
    let top = 0;
    while (state.phase === 'prep') {
      playRound(state, key);
      // 라운드를 치른 뒤의 유닛으로 본다. 그 라운드의 준비 단계에서 조합한 결과가 들어 있다.
      const at = state.last.round;
      if (key === 'both' && roundSetup(at).boss) {
        bossMet[at] = (bossMet[at] ?? 0) + 1;
        bossDown[at] = (bossDown[at] ?? 0) + state.last.bossKilled;
      }
      for (const u of state.units) {
        if (seen[defOf(u).grade] === null) seen[defOf(u).grade] = at;
        if (at <= LATE) top = Math.max(top, defOf(u).grade);
      }
    }
    if (key === 'both') {
      seen.forEach((r, g) => r !== null && firstSeen[g].push(r));
      topGrade[seen.reduce((best, r, g) => (r !== null ? g : best), 0)] += 1;
    }
    const cleared = state.phase === 'clear';
    const last = cleared ? TOTAL_ROUNDS : state.round - 1; // 마지막으로 넘긴 라운드
    for (let r = 1; r <= last; r += 1) passed[key][r] += 1;
    const row = byTop[key][top];
    row[0] += 1;
    [30, 35, 40].forEach((r, i) => { if (last >= r) row[i + 1] += 1; });
    ends.push(cleared ? TOTAL_ROUNDS + 1 : state.round);
    if (cleared) clears += 1;
    merges += state.totals.merges;
  }
  ends.sort((a, b) => a - b);
  summary.push({ key, ends, clears, merges });
}
const show = (v) => (v > TOTAL_ROUNDS ? '끝까지' : `${v}라운드`);
console.log(`\n## 방식별 도달 라운드 (방식마다 ${games}판${mergeRule ? `, 조합 규칙 ${mergeRule}` : ''})\n`);
console.log(`| 방식 | 하위 10% | 가운데 | 상위 10% | 10라운드를 넘긴 판 | 20라운드를 넘긴 판 | 30라운드를 넘긴 판 | 35라운드를 넘긴 판 | 40라운드를 넘긴 판 | ${TOTAL_ROUNDS}라운드까지 막은 판 |`);
console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const { key, ends, clears } of summary) {
  console.log(`| ${POLICIES[key].name} | ${show(quantile(ends, 0.1))} | ${show(quantile(ends, 0.5))} | ${show(quantile(ends, 0.9))} | ${pct(passed[key][10] / games)} | ${pct(passed[key][20] / games)} | ${pct(passed[key][30] / games)} | ${pct(passed[key][35] / games)} | ${pct(passed[key][40] / games)} | ${pct(clears / games)} |`);
}

console.log(`\n## ${LATE}라운드까지 나온 가장 높은 등급별 (방식마다 ${games}판)\n`);
console.log('| 방식 | 가장 높은 등급 | 판 수 | 30라운드를 넘긴 판 | 35라운드를 넘긴 판 | 40라운드를 넘긴 판 |');
console.log('| --- | --- | ---: | ---: | ---: | ---: |');
for (const key of ['both', 'full']) {
  GRADES.forEach((grade, g) => {
    const [n, a, b, c] = byTop[key][g];
    if (n) console.log(`| ${POLICIES[key].name} | ${grade.name} | ${n} | ${pct(a / n)} | ${pct(b / n)} | ${pct(c / n)} |`);
  });
}

console.log(`\n## 등급이 나오는 때 ("조합과 강화" ${games}판)\n`);
console.log('| 등급 | 한 번이라도 나온 판 | 처음 나온 라운드(가운데) | 그 판에서 가장 높았던 판 |');
console.log('| --- | ---: | ---: | ---: |');
GRADES.forEach((grade, g) => {
  if (!g) return;
  const list = [...firstSeen[g]].sort((a, b) => a - b);
  console.log(`| ${grade.name} | ${pct(list.length / games)} | ${list.length ? `${quantile(list, 0.5)}라운드` : '-'} | ${pct(topGrade[g] / games)} |`);
});

console.log(`\n## 보스 ("조합과 강화" ${games}판)\n`);
console.log('| 라운드 | 보스 | 체력 | 만난 판 | 그 가운데 처치한 판 |');
console.log('| ---: | --- | ---: | ---: | ---: |');
for (let r = 1; r <= TOTAL_ROUNDS; r += 1) {
  const boss = roundSetup(r).boss;
  if (!boss) continue;
  const met = bossMet[r] ?? 0;
  console.log(`| ${r} | ${boss.name} | ${boss.hp} | ${pct(met / games)} | ${met ? pct(bossDown[r] / met) : '-'} |`);
}

console.log('\n## 라운드 표\n');
console.log('| 라운드 | 적 | 체력 | 넘긴 판: 뽑기만 | 넘긴 판: 뽑기와 조합 | 넘긴 판: 조합과 강화 |');
console.log('| ---: | --- | ---: | ---: | ---: | ---: |');
for (let r = 1; r <= TOTAL_ROUNDS; r += 1) {
  const s = roundSetup(r);
  console.log(`| ${r} | ${s.boss ? `보스 ${s.boss.name}` : s.name} | ${s.boss ? s.boss.hp : s.hp} | ${pct(passed.draw[r] / games)} | ${pct(passed.merge[r] / games)} | ${pct(passed.both[r] / games)} |`);
}
