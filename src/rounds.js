// 라운드마다 오는 적. 라운드마다 생김새가 다른 적이 오고, 라운드가 오를수록 체력이 늘어난다.
// 생김새 말고는 모두 같다. 빠르거나 단단한 적 같은 구분은 두지 않는다.
import { ENEMIES_PER_ROUND, TOTAL_ROUNDS } from './config.js';

// 라운드 순서대로의 적. 그림은 sprites.js 에 같은 순서로 있다. color 는 쓰러질 때의 먼지 색이다.
export const ENEMIES = [
  { name: '물렁이', color: '#9be6cf' },
  { name: '버섯', color: '#f0a79d' },
  { name: '박쥐', color: '#b7a3dc' },
  { name: '달팽이', color: '#e9d79e' },
  { name: '거미', color: '#9a8fae' },
  { name: '쥐', color: '#cfcdd9' },
  { name: '까마귀', color: '#8a8aa3' },
  { name: '게', color: '#f2a58e' },
  { name: '선인장', color: '#a5dcab' },
  { name: '골렘', color: '#c3c8cf' },
  { name: '해골', color: '#f1ede0' },
  { name: '유령', color: '#e9edf6' },
  { name: '호박', color: '#f6bd82' },
  { name: '미라', color: '#e6dcc0' },
  { name: '도깨비', color: '#a5dcc4' },
  { name: '눈알', color: '#f0b3ae' },
  { name: '가면', color: '#cdbdf2' },
  { name: '허수아비', color: '#ecd6a4' },
  { name: '마녀', color: '#c9e6ae' },
  { name: '외눈박이', color: '#ecc9a9' },
  { name: '임프', color: '#f2a094' },
  { name: '가고일', color: '#c0c7d0' },
  { name: '도롱뇽', color: '#f7b98c' },
  { name: '기사', color: '#b3bdcc' },
  { name: '주술사', color: '#cfa57c' },
  { name: '파리지옥', color: '#b3e29f' },
  { name: '악마', color: '#e58f97' },
  { name: '사신', color: '#9c9cb8' },
  { name: '와이번', color: '#9ad2e8' },
  { name: '마왕', color: '#b59ad6' },
];

// 균형을 맞출 때 건드리는 값
export const TUNING = {
  hpBase: 8, // 체력에 더해지는 바닥
  hpScale: 5.4, // 라운드 번호의 거듭제곱에 곱하는 값
  hpPower: 1.9,
  speed: 2.0, // 적이 1초에 가는 칸 수
  spacing: 1.1, // 적 사이의 간격(칸)
};

export const baseHp = (round) => TUNING.hpBase + TUNING.hpScale * round ** TUNING.hpPower;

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
  };
}
