// 게임 전체에서 쓰는 값. 규칙을 바꿀 때는 이 파일부터 본다.
export const TITLE = '랜덤 유닛 디펜스';
export const CHANNEL = 'random-unit-defense';

// ───── 사용자가 정한 규칙
export const LIVES = 5; // 적이 이만큼 길 끝을 통과하면 게임 오버
export const ENEMIES_PER_ROUND = 20; // 라운드마다 한 줄로 오는 적의 수
export const FIRST_DRAWS = 5; // 첫 라운드에 뽑을 수 있는 일반 유닛
export const MERGE_COUNT = 3; // 조합에 드는 유닛 수

// ───── 조합 규칙
// 조합할 수 있는 묶음은 mergeKey 가 같은 유닛들이다. 규칙을 바꾸려면 MERGE_RULE 한 줄만 바꾼다.
//   'same'   : 똑같은 유닛(45종 가운데 같은 한 종) 3마리. 사용자가 정한 규칙이다
//   'family' : 같은 등급이고 같은 계열(정령형·짐승형·기계형)인 유닛 3마리
export const MERGE_RULE = 'same';

export function mergeKey(def, rule = MERGE_RULE) {
  return rule === 'family' ? `${def.grade}:${def.family}` : def.id;
}

// ───── 이 게임에서 정한 규칙
export const TOTAL_ROUNDS = 30; // 마지막 라운드
export const DRAWS_PER_ROUND = 6; // 2라운드부터 라운드마다 받는 일반 유닛 뽑기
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
