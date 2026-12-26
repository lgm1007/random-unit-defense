// 정해진 방식으로 조작하는 프로그램에게 여러 판을 시켜 몇 라운드까지 가는지 잰다.
// 사용: node tools/sim.mjs [판 수=300] [--merge=family|same] [--rounds]
import { createGame } from '../src/core.js';
import { POLICIES, playGame, playRound } from '../src/bot.js';
import { TOTAL_ROUNDS } from '../src/config.js';

const args = process.argv.slice(2);
const games = Number(args.find((a) => /^\d+$/.test(a)) ?? 300);
const mergeRule = (args.find((a) => a.startsWith('--merge=')) ?? '').split('=')[1] || undefined;
const perRound = args.includes('--rounds');

const pct = (v) => `${Math.round(v * 100)}%`;
const quantile = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];

console.log(`판 수 ${games}, 조합 규칙 ${mergeRule ?? '기본'}`);
console.log('방식 | 끝난 라운드(하위 10% / 가운데 / 상위 10%) | 평균 | 10라운드 통과 | 20라운드 통과 | 끝까지');
for (const [key, policy] of Object.entries(POLICIES)) {
  const ends = [];
  let clears = 0;
  let over10 = 0;
  let over20 = 0;
  const leaks = Array(TOTAL_ROUNDS + 1).fill(0);
  const alive = Array(TOTAL_ROUNDS + 1).fill(0);
  for (let i = 0; i < games; i += 1) {
    const state = createGame(1000 + i, { mergeRule });
    if (perRound) {
      while (state.phase === 'prep') {
        const r = state.round;
        alive[r] += 1;
        playRound(state, key);
        leaks[r] += state.last.leaked;
      }
    }
    const result = playGame(state, key);
    ends.push(result.clear ? TOTAL_ROUNDS + 1 : result.round);
    if (result.clear) clears += 1;
    if (result.clear || result.round > 10) over10 += 1;
    if (result.clear || result.round > 20) over20 += 1;
  }
  ends.sort((a, b) => a - b);
  const mean = ends.reduce((a, b) => a + b, 0) / games;
  const show = (v) => (v > TOTAL_ROUNDS ? '끝' : v);
  console.log(`${policy.name} | ${show(quantile(ends, 0.1))} / ${show(quantile(ends, 0.5))} / ${show(quantile(ends, 0.9))} | ${mean.toFixed(1)} | ${pct(over10 / games)} | ${pct(over20 / games)} | ${pct(clears / games)}`);
  if (perRound) {
    const row = [];
    for (let r = 1; r <= TOTAL_ROUNDS; r += 1) if (alive[r]) row.push(`${r}:${(leaks[r] / alive[r]).toFixed(1)}`);
    console.log(`  라운드별 평균 통과 수  ${row.join(' ')}`);
  }
}
