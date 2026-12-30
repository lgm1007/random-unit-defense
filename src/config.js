// 게임 전체에서 쓰는 값. 규칙을 바꿀 때는 이 파일부터 본다.
export const TITLE = '랜덤 유닛 디펜스';
export const CHANNEL = 'random-unit-defense';

// ───── 사용자가 정한 규칙
export const LIVES = 5; // 적이 이만큼 길 끝을 통과하면 게임 오버
export const ENEMIES_PER_ROUND = 20; // 라운드마다 한 줄로 오는 적의 수. 보스 라운드에는 보스 1마리만 온다
export const FIRST_DRAWS = 5; // 첫 라운드에 받는 뽑기
export const MERGE_COUNT = 3; // 조합에 드는 유닛 수
export const TOTAL_ROUNDS = 50; // 마지막 라운드
export const DRAWS_PER_ROUND = 3; // 라운드가 끝날 때마다 받는 뽑기
export const DRAWS_AFTER_BOSS = 5; // 보스 라운드가 끝나면 받는 뽑기. 보스를 놓쳐도 받는다
// 뽑기에서 일반, 레어, 에픽, 유니크가 나올 확률. 처음 5번에도 똑같이 적용한다. 화면에는 보여 주지 않는다.
export const DRAW_ODDS = [0.74, 0.2, 0.05, 0.01];
export const BOSS_EVERY = 10; // 이 라운드마다 보스 라운드다. 다른 적 없이 보스 1마리만 천천히 온다
export const BOSS_LIVES = 3; // 보스를 놓치면 깎이는 목숨
export const BOSS_GOLD = 100; // 보스를 처치하면 받는 골드
// 라운드 → 그 라운드가 끝나면 받는 루비. 보스 라운드에서 보스를 놓쳐도 게임 오버가 아니면 받는다.
export const RUBY_REWARDS = { 10: 1, 15: 1, 20: 2, 25: 2, 30: 3, 35: 3, 40: 4, 45: 4 };
export const rubyReward = (round) => RUBY_REWARDS[round] ?? 0;
export const EPIC_DRAW_COST = 1; // 에픽 유닛 뽑기에 드는 루비
export const EPIC_GRADE = 2;

// ───── 조합 규칙
// 조합할 수 있는 묶음은 mergeKey 가 같은 유닛들이다. 규칙을 바꾸려면 MERGE_RULE 한 줄만 바꾼다.
//   'same'   : 똑같은 유닛(36종 가운데 같은 한 종) 3마리. 사용자가 정한 규칙이다
//   'family' : 같은 등급이고 같은 계열(정령형·동물형·식물형)인 유닛 3마리
export const MERGE_RULE = 'same';

export function mergeKey(def, rule = MERGE_RULE) {
  return rule === 'family' ? `${def.grade}:${def.family}` : def.id;
}

// ───── 이 게임에서 정한 규칙
export const UPGRADE_STEP = 0.15; // 계열 강화 한 단계가 올리는 공격력 비율
export const UPGRADE_MAX = 20;
export const upgradeCost = (level) => 20 + 10 * level; // level 단계에서 다음 단계로 가는 값

export const TICK = 1 / 30; // 계산 한 번이 나아가는 시간(초). 화면 주사율과 무관하게 결과가 같다

// ───── 전장
// 유닛을 세우는 네모난 땅 아홉 곳이 3 × 3 으로 놓이고, 땅과 땅 사이가 길이다.
// 좌표는 칸 단위이고 칸의 가운데가 정수다. y 는 아래로 갈수록 커진다.
export const COLS = 11;
export const ROWS = 8;
// 땅: x, y 는 왼쪽 위 자리의 좌표, w × h 는 자리 수. 바깥 여덟 곳은 6자리, 가운데는 4자리다.
export const LANDS = [
  { key: '11', name: '11시', x: 0, y: 0, w: 3, h: 2 },
  { key: '12', name: '12시', x: 4, y: 0, w: 3, h: 2 },
  { key: '1', name: '1시', x: 8, y: 0, w: 3, h: 2 },
  { key: '9', name: '9시', x: 0, y: 3, w: 3, h: 2 },
  { key: 'c', name: '가운데', x: 4.5, y: 3, w: 2, h: 2 },
  { key: '3', name: '3시', x: 8, y: 3, w: 3, h: 2 },
  { key: '7', name: '7시', x: 0, y: 6, w: 3, h: 2 },
  { key: '6', name: '6시', x: 4, y: 6, w: 3, h: 2 },
  { key: '5', name: '5시', x: 8, y: 6, w: 3, h: 2 },
];
// 땅 사이의 길: 가로 둘(y), 세로 둘(x)
export const ROADS = { rows: [2, 5], cols: [3, 7] };
// 적이 지나는 길의 꺾이는 점. 9시와 7시 사이로 들어와 가운데 땅의 아래, 오른쪽, 위를 돌고
// 11시와 12시 사이로 나간다. 오른쪽 → 위 → 왼쪽 → 위 순서로 꺾인다.
export const PATH_POINTS = [
  [-2.5, 5],
  [7, 5],
  [7, 2],
  [3, 2],
  [3, -1],
];
export const PATH_DIRECTIONS = ['오른쪽', '위', '왼쪽', '위'];
