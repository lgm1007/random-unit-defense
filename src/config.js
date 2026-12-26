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
//   'family' : 같은 등급이고 같은 계열(정령형·짐승형·기계형)인 유닛 3마리
//   'same'   : 같은 등급이고 완전히 같은 유닛 3마리
export const MERGE_RULE = 'family';

export function mergeKey(def, rule = MERGE_RULE) {
  return rule === 'same' ? def.id : `${def.grade}:${def.family}`;
}

// ───── 이 게임에서 정한 규칙
export const TOTAL_ROUNDS = 30; // 마지막 라운드
export const DRAWS_PER_ROUND = 4; // 2라운드부터 라운드마다 받는 일반 유닛 뽑기
export const UPGRADE_STEP = 0.15; // 계열 강화 한 단계가 올리는 공격력 비율
export const UPGRADE_MAX = 20;
export const upgradeCost = (level) => 20 + 10 * level; // level 단계에서 다음 단계로 가는 값

export const ARMOR_FLOOR = 0.35; // 방어력으로 줄어도 피해는 이 비율 아래로 내려가지 않는다
export const TICK = 1 / 30; // 계산 한 번이 나아가는 시간(초). 화면 주사율과 무관하게 결과가 같다

// ───── 전장
export const COLS = 12;
export const ROWS = 7;
// 길의 꺾이는 점(칸 좌표, 칸의 가운데). 오른쪽 → 위 → 왼쪽 → 아래 → 왼쪽 → 위 순서로 꺾인다.
// 왼쪽 가장자리 밖에서 들어와 위쪽 가장자리 밖으로 나간다. y 는 아래로 갈수록 커진다.
export const PATH_POINTS = [
  [-1, 5],
  [10, 5],
  [10, 1],
  [5, 1],
  [5, 3],
  [2, 3],
  [2, -1],
];
export const PATH_DIRECTIONS = ['오른쪽', '위', '왼쪽', '아래', '왼쪽', '위'];
