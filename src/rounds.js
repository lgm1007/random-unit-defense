// 라운드마다 오는 적. 끝자리 숫자로 종류가 정해진다.
import { ENEMIES_PER_ROUND, TOTAL_ROUNDS } from './config.js';

export const ENEMY_KINDS = {
  normal: { name: '보통 적', short: '보통', speed: 1, hp: 1, armor: 0, note: '특별한 점이 없다.' },
  fast: { name: '빠른 적', short: '빠름', speed: 1.5, hp: 0.7, armor: 0, note: '1.5배 빠르고 체력이 낮다. 느리게 하거나 멈추면 편하다.' },
  armored: { name: '단단한 적', short: '단단함', speed: 0.85, hp: 0.9, armor: 0.03, note: '맞을 때마다 방어력만큼 피해를 줄인다. 철갑과 중독은 방어력을 무시한다.' },
  boss: { name: '대장', short: '대장', speed: 1, hp: 0.8, armor: 0, note: '줄 맨 뒤에 체력이 많은 대장이 온다. 대장은 감속과 기절이 절반만 듣는다.' },
};

// 1~10라운드의 종류. 11라운드부터 같은 순서로 되풀이한다.
const PATTERN = ['normal', 'normal', 'fast', 'normal', 'armored', 'normal', 'fast', 'armored', 'normal', 'boss'];

// 균형을 맞출 때 건드리는 값
export const TUNING = {
  hpBase: 8, // 1라운드 체력에 더해지는 바닥
  hpScale: 3.85, // 라운드 번호의 거듭제곱에 곱하는 값
  hpPower: 1.9,
  speed: 2.0, // 보통 적이 1초에 가는 칸 수
  spacing: 1.1, // 적 사이의 간격(칸)
  bossHp: 6, // 대장의 체력 배수(그 라운드 보통 적 기준)
  bossSpeed: 0.75,
  bossGold: 10,
};

export const baseHp = (round) => TUNING.hpBase + TUNING.hpScale * round ** TUNING.hpPower;

// base 를 따로 주면 그 값을 기준 체력으로 쓴다(균형을 잴 때만 쓴다).
export function roundSetup(round, base = baseHp(Math.max(1, Math.min(TOTAL_ROUNDS, round | 0)))) {
  const r = Math.max(1, Math.min(TOTAL_ROUNDS, round | 0));
  const kind = PATTERN[(r - 1) % PATTERN.length];
  const k = ENEMY_KINDS[kind];
  const hp = Math.round(base * k.hp);
  const speed = TUNING.speed * k.speed;
  const setup = {
    round: r,
    kind,
    name: k.name,
    note: k.note,
    count: ENEMIES_PER_ROUND,
    hp,
    speed,
    armor: Math.round(base * k.armor),
    gold: 1,
    interval: TUNING.spacing / speed,
    tier: Math.floor((r - 1) / PATTERN.length), // 그림의 색을 바꾸는 데 쓴다
    boss: null,
  };
  if (kind === 'boss') {
    setup.boss = { hp: Math.round(base * TUNING.bossHp), speed: TUNING.speed * TUNING.bossSpeed, gold: TUNING.bossGold };
  }
  return setup;
}
