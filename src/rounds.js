// 라운드마다 오는 적. 라운드마다 생김새가 다른 적이 오고, 라운드가 오를수록 체력이 늘어난다.
// 적은 모두 사람이거나 사람이 만든 것이다. 생김새 말고는 모두 같고, 빠르거나 단단한 적 같은 구분은 두지 않는다.
// 10라운드마다 그 라운드의 적 뒤에 보스가 1마리 더 온다.
import { ENEMIES_PER_ROUND, TOTAL_ROUNDS, BOSS_EVERY, BOSS_LIVES } from './config.js';
import { FOES, BOSSES as BOSS_LIST } from './enemies.js';

// 라운드 순서대로의 적과 보스. 그림은 enemies.js 에 있다. color 는 쓰러질 때의 먼지 색이다.
export const ENEMIES = FOES.map(({ name, color }) => ({ name, color }));
export const BOSSES = BOSS_LIST.map(({ name, color }) => ({ name, color }));

// 균형을 맞출 때 건드리는 값
export const TUNING = {
  hpBase: 8, // 체력에 더해지는 바닥
  hpScale: 2, // 라운드 번호의 거듭제곱에 곱하는 값
  hpPower: 2,
  speed: 1.45, // 적이 1초에 가는 칸 수
  spacing: 0.9, // 적 사이의 간격(칸)
  bossHp: 9, // 보스의 체력은 그 라운드 적의 몇 배인가
};

export const baseHp = (round) => TUNING.hpBase + TUNING.hpScale * round ** TUNING.hpPower;

// 보스가 오는 라운드면 보스의 구성을, 아니면 null 을 돌려준다.
export const isBossRound = (round) => round % BOSS_EVERY === 0;
function bossOf(round, base) {
  if (!isBossRound(round)) return null;
  const index = (round / BOSS_EVERY - 1) % BOSSES.length;
  return {
    look: ENEMIES.length + index, // 생김새 번호는 적 50종 뒤에 이어진다
    name: BOSSES[index].name,
    color: BOSSES[index].color,
    hp: Math.round(base * TUNING.bossHp),
    lives: BOSS_LIVES,
  };
}

// base 를 따로 주면 그 값을 체력으로 쓴다(균형을 잴 때만 쓴다).
export function roundSetup(round, base = baseHp(Math.max(1, Math.min(TOTAL_ROUNDS, round | 0)))) {
  const r = Math.max(1, Math.min(TOTAL_ROUNDS, round | 0));
  const look = (r - 1) % ENEMIES.length;
  return {
    round: r,
    look, // 생김새 번호
    name: ENEMIES[look].name,
    color: ENEMIES[look].color,
    count: ENEMIES_PER_ROUND,
    hp: Math.round(base),
    speed: TUNING.speed,
    gold: 1,
    interval: TUNING.spacing / TUNING.speed,
    boss: bossOf(r, base),
  };
}
