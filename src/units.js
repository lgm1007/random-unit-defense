// 유닛 36종. 일반과 레전드는 9종(계열마다 세 갈래), 레어, 에픽, 유니크는 6종(계열마다 두 갈래)이다.
// 한 갈래는 같은 특성을 등급이 오를수록 세게 쓴다(불씨 → 도깨비불 → 불기둥 → 태양의 화신).
// 갈래의 skip 에 적은 등급에는 유닛이 없다. 정령형과 식물형은 갈래마다 한 등급씩 비고(레어는 번개·향기, 에픽은 서리·씨앗, 유니크는 불꽃·가시),
// 동물형은 발톱 갈래가 레어, 에픽, 유니크에서 모두 빠진다.
// 계열은 정령형, 동물형, 식물형이다.

// 등급. power 는 일반 등급 하나를 1로 본 세기다. 세 마리를 조합하면 3이 아니라 3.6이 되므로 조합할수록 이득이다.
export const GRADES = [
  { id: 'common', name: '일반', power: 1, color: '#b8c2cc' },
  { id: 'rare', name: '레어', power: 3.6, color: '#4aa8ff' },
  { id: 'epic', name: '에픽', power: 13, color: '#b97aff' },
  { id: 'unique', name: '유니크', power: 47, color: '#ffb52e' },
  { id: 'legend', name: '레전드', power: 170, color: '#ff5d73' },
];

export const FAMILIES = [
  { id: 'spirit', name: '정령형', color: '#58c7d8', note: '사거리 보통. 여러 적을 한꺼번에 다룬다' },
  { id: 'beast', name: '동물형', color: '#e0935a', note: '사거리가 짧고 한 마리에게 세다' },
  { id: 'plant', name: '식물형', color: '#8fcf6a', note: '사거리가 길다' },
];

const BASE_DPS = 10; // 일반 등급의 기준 초당 피해
// 등급이 오르면 한 발이 세질 뿐 아니라 더 자주 쏘고 더 멀리 본다. 적은 수로도 여러 적을 상대할 수 있게 하려는 것이다.
const QUICKER = [1, 0.87, 0.77, 0.69, 0.62]; // 등급별 공격 간격 배수
const FARTHER = [0, 0.12, 0.24, 0.36, 0.5]; // 등급별로 더해지는 사거리(칸)

// 갈래. share 는 기준 초당 피해 가운데 이 갈래가 직접 주는 몫이고, 나머지는 특성이 채운다.
const LINES = [
  {
    key: 'flame', family: 'spirit', label: '불꽃', kind: 'splash', share: 0.5, interval: 1.3, range: 2.3,
    names: ['불씨', '도깨비불', '불기둥', '용암 정령', '태양의 화신'],
    radius: [1.25, 1.35, 1.5, 1.7, 2.0], ratio: 0.6, skip: 3,
  },
  {
    key: 'frost', family: 'spirit', label: '서리', kind: 'slow', share: 0.45, interval: 1.0, range: 2.3,
    names: ['이슬', '서리꽃', '눈보라', '빙하 파수꾼', '겨울 군주'],
    slow: [0.3, 0.34, 0.38, 0.42, 0.5], duration: 2, radius: [1.3, 1.4, 1.5, 1.7, 2.0], skip: 2,
  },
  {
    key: 'storm', family: 'spirit', label: '번개', kind: 'chain', share: 0.42, interval: 1.1, range: 2.5,
    names: ['정전기', '번갯불', '뇌운', '폭풍 술사', '천둥의 왕'],
    jumps: [2, 2, 3, 3, 5], falloff: 0.7, reach: 1.8, skip: 1,
  },
  {
    key: 'claw', family: 'beast', label: '발톱', kind: 'crit', share: 0.75, interval: 0.7, range: 1.6,
    names: ['들고양이', '살쾡이', '늑대', '표범', '백호'],
    chance: [0.25, 0.28, 0.31, 0.35, 0.4], times: 2.5, skip: [1, 2, 3],
  },
  {
    key: 'venom', family: 'beast', label: '독니', kind: 'poison', share: 0.3, interval: 1.2, range: 1.9,
    names: ['풀개구리', '독두꺼비', '방울뱀', '전갈', '독룡'],
    poison: 0.5, duration: 3,
  },
  {
    key: 'horn', family: 'beast', label: '뿔', kind: 'stun', share: 1.0, interval: 1.5, range: 1.6,
    names: ['산양', '멧돼지', '들소', '코뿔소', '매머드'],
    chance: [0.2, 0.22, 0.25, 0.28, 0.35], duration: [0.6, 0.7, 0.8, 0.9, 1.1],
  },
  {
    key: 'thorn', family: 'plant', label: '가시', kind: 'pierce', share: 0.68, interval: 2.0, range: 3.6,
    names: ['엉겅퀴', '선인장', '장미', '가시덩굴', '가시 거목'],
    width: 0.4, skip: 3,
  },
  {
    key: 'seed', family: 'plant', label: '씨앗', kind: 'rapid', share: 0.85, interval: 0.22, range: 2.8,
    names: ['완두', '옥수수', '해바라기', '석류나무', '세계수'], skip: 2,
  },
  {
    key: 'bloom', family: 'plant', label: '향기', kind: 'aura', share: 0.3, interval: 1.0, range: 2.6,
    names: ['민들레', '라벤더', '백합', '연꽃', '벚나무'],
    haste: [0.15, 0.18, 0.22, 0.28, 0.36], skip: 1,
  },
];

export const TRAIT_NAMES = {
  splash: '범위', slow: '감속', chain: '연쇄', crit: '치명타', poison: '중독', stun: '기절', pierce: '관통', rapid: '연사', aura: '향기',
};

const pct = (v) => `${Math.round(v * 100)}%`;
export const fmt = (v) => (v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10));

function describe(u) {
  const t = u.trait;
  switch (t.kind) {
    case 'splash':
      return `맞은 적 둘레 ${t.radius}칸 안의 적에게도 피해의 ${pct(t.ratio)}를 준다.`;
    case 'slow':
      return t.radius > 0
        ? `맞은 적과 그 둘레 ${t.radius}칸 안의 적을 ${t.duration}초 동안 ${pct(t.slow)} 느리게 한다.`
        : `맞은 적을 ${t.duration}초 동안 ${pct(t.slow)} 느리게 한다.`;
    case 'chain':
      return `가까운 적 ${t.jumps}마리에게 옮겨 간다. 옮겨 갈 때마다 피해가 ${pct(1 - t.falloff)} 줄어든다.`;
    case 'crit':
      return `${pct(t.chance)} 확률로 ${t.times}배의 피해를 준다.`;
    case 'poison':
      return `${t.duration}초 동안 1초마다 ${fmt(t.dps)}의 피해를 준다. 중독되지 않은 적부터 노린다.`;
    case 'stun':
      return `${pct(t.chance)} 확률로 적을 ${t.duration}초 동안 멈춘다.`;
    case 'pierce':
      return '가시가 사거리 끝까지 곧게 나아가며 닿는 적을 모두 맞힌다.';
    case 'rapid':
      return '작은 씨앗을 쉬지 않고 쏜다.';
    case 'aura':
      return `같은 땅에 선 유닛의 공격 속도를 ${pct(t.haste)} 올린다.`;
    default:
      return '';
  }
}

function build() {
  const list = [];
  GRADES.forEach((grade, g) => {
    for (const line of LINES) {
      if ([line.skip].flat().includes(g)) continue; // 이 등급에는 이 갈래의 유닛이 없다
      const dps = BASE_DPS * grade.power;
      const interval = Math.round(line.interval * QUICKER[g] * 100) / 100;
      const raw = dps * line.share * interval;
      const trait = { kind: line.kind };
      if (line.kind === 'splash') Object.assign(trait, { radius: line.radius[g], ratio: line.ratio });
      if (line.kind === 'slow') Object.assign(trait, { slow: line.slow[g], duration: line.duration, radius: line.radius[g] });
      if (line.kind === 'chain') Object.assign(trait, { jumps: line.jumps[g], falloff: line.falloff, reach: line.reach });
      if (line.kind === 'crit') Object.assign(trait, { chance: line.chance[g], times: line.times });
      if (line.kind === 'poison') Object.assign(trait, { dps: Number(fmt(dps * line.poison)), duration: line.duration });
      if (line.kind === 'stun') Object.assign(trait, { chance: line.chance[g], duration: line.duration[g] });
      if (line.kind === 'aura') Object.assign(trait, { haste: line.haste[g] });
      if (line.kind === 'pierce') Object.assign(trait, { width: line.width });
      const unit = {
        id: `${line.key}-${g + 1}`,
        name: line.names[g],
        line: line.key,
        lineName: line.label,
        family: line.family,
        grade: g,
        atk: Number(fmt(raw)),
        interval,
        range: Math.round((line.range + FARTHER[g]) * 100) / 100,
        trait,
      };
      unit.desc = describe(unit);
      list.push(unit);
    }
  });
  return list;
}

export const UNIT_LIST = build();
export const UNITS = Object.fromEntries(UNIT_LIST.map((u) => [u.id, u]));
export const LINE_KEYS = LINES.map((l) => l.key);
export const LINE_LABELS = LINES.map((l) => l.label);
// 등급 g 의 유닛을 갈래 순서대로. 그 등급에 없는 갈래는 null 이다(표를 그릴 때 쓴다).
export const gradeRow = (g) => LINE_KEYS.map((key) => UNITS[`${key}-${g + 1}`] ?? null);
export const unitsOfGrade = (g) => UNIT_LIST.filter((u) => u.grade === g);
export const familyOf = (id) => FAMILIES.find((f) => f.id === id);
export const familyIndex = (id) => FAMILIES.findIndex((f) => f.id === id);
