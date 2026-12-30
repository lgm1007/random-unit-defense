// 화면 흐름, 입력, 저장, 바깥 창에 보내는 메시지, 확인용 API.
import {
  CHANNEL, LIVES, TOTAL_ROUNDS, MERGE_COUNT, UPGRADE_STEP, UPGRADE_MAX, DRAWS_PER_ROUND, DRAWS_AFTER_BOSS, FIRST_DRAWS, ENEMIES_PER_ROUND, TICK,
  BOSS_EVERY, BOSS_LIVES, BOSS_GOLD, EPIC_DRAW_COST, RUBY_REWARDS,
} from './config.js';
import { UNITS, UNIT_LIST, GRADES, FAMILIES, TRAIT_NAMES, LINE_LABELS, gradeRow, fmt, familyOf } from './units.js';
import { roundSetup } from './rounds.js';
import * as core from './core.js';
import { SLOTS, slotX, slotY, slotPlace, slotLand, bySlotOrder, pathAt } from './path.js';
import { parseSeed, newSeed } from './rng.js';
import { createField, shotDuration } from './field.js';
import { unitCanvas, figureCanvas, enemyCanvas } from './sprites.js';
import { POLICIES, prepare, playRound } from './bot.js';

const $ = (sel) => document.querySelector(sel);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// 요소 만들기: h('p', { class: 'a', text: '글' }, 자식...)
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value == null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'text') el.textContent = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key === 'style') Object.assign(el.style, value);
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) if (child != null && child !== false) el.append(child);
  return el;
}

// 요소의 내용을 바꾼다. 비어 있는 값은 건너뛴다.
function put(el, ...children) {
  el.replaceChildren(...children.flat().filter((c) => c != null && c !== false && c !== ''));
}

const stage = $('#stage');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(window.location.search);
const urlSeed = parseSeed(params.get('seed'));
const urlRound = params.has('round') ? clamp(Number(params.get('round')) | 0, 1, TOTAL_ROUNDS) : null;
const testMode = urlSeed !== null || urlRound !== null; // 이 옵션으로 열면 저장을 읽지도 쓰지도 않는다

// ───── 저장
const SAVE_KEY = `${CHANNEL}:save:v3`; // 앞 판의 진행은 전장과 유닛이 달라 읽지 않는다
const BEST_KEY = `${CHANNEL}:best:v1`;
function readStore(key) {
  try {
    return JSON.parse(window.localStorage.getItem(key));
  } catch {
    return null;
  }
}
function writeStore(key, value) {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장소를 쓸 수 없으면 저장 없이 진행한다.
  }
}

// ───── 상태
const S = {
  screen: 'title', // title | play
  game: null,
  ended: null, // null | 'over' | 'clear'
  selected: null, // 고른 유닛의 uid
  moving: false, // 옮길 자리를 고르는 중
  merge: null, // 조합 중이면 { hover: 가리킨 유닛의 uid, fresh: 방금 얻은 유닛의 uid }
  lastMerged: null, // 방금 조합으로 얻은 유닛의 id
  speed: 1,
  paused: false,
  clock: 0, // 화면 효과가 쓰는 시계(초)
  effects: [],
  fx: new Map(), // uid → { born, kick, kx, ky }
  best: 0,
  focusSlot: SLOTS[0],
  held: false, // 참이면 화면이 스스로 시간을 보내지 않는다(API 의 advance 로만 나아간다)
};

const field = createField($('#field-canvas'));

function save() {
  if (testMode || !S.game) return;
  if (S.game.phase === 'prep') writeStore(SAVE_KEY, core.snapshot(S.game));
  else if (S.game.phase === 'over' || S.game.phase === 'clear') writeStore(SAVE_KEY, null);
}

// ───── 바깥 페이지에 알리기
function post(type, value) {
  const message = { type: `${CHANNEL}:${type}`, value };
  try {
    if (window.parent && window.parent !== window) window.parent.postMessage(message, '*');
  } catch {
    // 바깥 창에 닿지 못해도 게임은 이어진다.
  }
  stage.dispatchEvent(new CustomEvent(message.type, { detail: { value } }));
}

const live = $('#live');
function say(text) {
  live.textContent = '';
  window.setTimeout(() => {
    live.textContent = text;
  }, 30);
}

let toastTimer = 0;
function toast(text) {
  const el = $('#toast');
  el.hidden = true;
  void el.offsetWidth;
  el.textContent = text;
  el.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.hidden = true;
  }, 2600);
}

let warnTimer = 0;
let warnText = '';
function warn(text) {
  warnText = text;
  say(text);
  renderActions();
  window.clearTimeout(warnTimer);
  warnTimer = window.setTimeout(() => {
    warnText = '';
    renderActions();
  }, 2600);
}

// ───── 글
const gradeName = (g) => GRADES[g].name;
const familyName = (id) => familyOf(id).name;
const unitLabel = (def) => `${gradeName(def.grade)} ${familyName(def.family)} ${def.name}`;
const groupLabel = (group) => (group.unitId ? `${gradeName(group.grade)} · ${UNITS[group.unitId].name}` : `${gradeName(group.grade)} · ${familyName(group.family)}`);
const mergeRuleText = () => (S.game?.mergeRule === 'family' ? `같은 등급, 같은 계열 ${MERGE_COUNT}마리` : `똑같은 유닛 ${MERGE_COUNT}마리`);

// 가진 유닛을 종류별로 센다.
function countKinds() {
  const counts = new Map();
  for (const u of S.game.units) counts.set(u.id, (counts.get(u.id) ?? 0) + 1);
  return counts;
}
// 조합할 수 있는 묶음에 든 유닛의 종류
const readyKinds = () => new Set(core.mergeGroups(S.game).flatMap((g) => g.uids.map((uid) => core.unitById(S.game, uid).id)));

// ───── 크기 맞추기
function layout() {
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  if (!W || !H) return;
  const wide = W / H >= 1.15;
  const u = wide ? Math.min(W / 112, H / 63) : Math.min(W / 37.5, H / 72);
  stage.style.setProperty('--u', `${u}px`);
  stage.style.setProperty('--t', `${clamp(Math.min(W / 37, H / 24), 4, 15)}px`);
  stage.dataset.layout = wide ? 'wide' : 'tall';
  const tiny = W < 300 || H < 250 || (W < 430 && H < 430);
  stage.toggleAttribute('data-tiny', tiny);
  $('#title-small').hidden = !tiny;
  const el = $('#field');
  if (el.clientWidth && el.clientHeight) {
    field.resize(el.clientWidth, el.clientHeight);
    placeCells();
  }
  if (S.screen === 'title') paintTitle();
  drawField();
}

// ───── 대기 화면의 배경: 전장의 한 장면을 틀에 꽉 차게 그린다
// [유닛, 자리 번호]. 자리 번호는 땅마다 6개씩(가운데는 4개) 이어진다.
const TITLE_UNITS = [
  ['storm-5', 24], ['flame-3', 25], ['horn-4', 26], ['storm-3', 27],
  ['thorn-1', 7], ['frost-2', 9], ['seed-2', 10], ['venom-2', 11],
  ['frost-4', 20], ['horn-1', 21], ['flame-1', 22], ['claw-1', 23],
  ['venom-3', 28], ['storm-1', 29], ['seed-1', 31],
  ['horn-2', 40], ['thorn-3', 41], ['bloom-1', 42], ['frost-1', 44],
  ['horn-2', 34], ['venom-2', 35], ['flame-2', 36],
  ['horn-3', 5], ['bloom-3', 2], ['venom-1', 46], ['thorn-2', 15],
];

function titleScene() {
  const units = TITLE_UNITS.map(([id, slot], i) => ({ uid: i + 1, id, slot, cd: 0, haste: 0 }));
  const enemies = [];
  for (let i = 0; i < 12; i += 1) {
    const e = { eid: i + 1, look: 9, hp: 100 - ((i * 37) % 60), maxHp: 100, dist: 2.4 + i * 1.4, slowT: 0, poisonT: 0, stunT: 0 };
    pathAt(e.dist, e);
    enemies.push(e);
  }
  return { game: { units, enemies }, clock: 0, selected: null, merge: null, effects: [], fx: new Map(), reduced: true };
}

function paintTitle() {
  const canvas = $('#title-canvas');
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  const ratio = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * ratio);
  canvas.height = Math.round(H * ratio);
  const off = document.createElement('canvas');
  const view = createField(off);
  view.resize(W, H);
  view.draw(titleScene());
  canvas.getContext('2d').drawImage(off, 0, 0, canvas.width, canvas.height);
}

// ───── 그리기
const scene = () => ({
  game: S.game,
  clock: S.clock,
  selected: S.selected,
  kind: S.selected != null ? core.unitById(S.game, S.selected)?.id : null,
  counts: countKinds(),
  ready: readyKinds(),
  moving: S.moving,
  merge: S.merge ? { picks: mergePreview(), candidates: new Set(core.mergeGroups(S.game).flatMap((g) => g.uids)), fresh: S.merge.fresh } : null,
  effects: S.effects,
  fx: S.fx,
  reduced: motion.matches,
});

// 조합 중에 가리킨 유닛과, 함께 재료가 될 두 마리. 첫째가 새 유닛이 설 자리다.
function mergePreview() {
  const uid = S.merge?.hover;
  const mates = uid != null ? core.mergeMates(S.game, uid) : null;
  return mates ? [uid, ...mates] : [];
}

function drawField() {
  if (S.screen !== 'play' || !S.game) return;
  field.draw(scene());
}

// ───── 위쪽 줄
function renderTop() {
  const g = S.game;
  $('#top-round').textContent = `라운드 ${g.round}`;
  $('#top-total').textContent = `/${TOTAL_ROUNDS}`;
  const lives = $('#top-lives');
  if (lives.childElementCount !== LIVES) lives.replaceChildren(...Array.from({ length: LIVES }, () => h('i', { class: 'heart' })));
  [...lives.children].forEach((el, i) => el.classList.toggle('heart--lost', i >= g.lives));
  lives.setAttribute('aria-label', `목숨 ${g.lives}`);
  $('#top-gold').textContent = String(g.gold);
  $('#top-ruby').textContent = String(g.rubies);
  $('#top-enemies').textContent = g.phase === 'wave' ? `남은 적 ${g.wave.toSpawn + g.wave.bossLeft + g.enemies.length}` : g.phase === 'prep' ? '준비 중' : '';
  $('#btn-speed-1').setAttribute('aria-pressed', String(S.speed === 1));
  $('#btn-speed-2').setAttribute('aria-pressed', String(S.speed === 2));
  $('#btn-speed-4').setAttribute('aria-pressed', String(S.speed === 4));
  const pause = $('#btn-pause');
  pause.textContent = S.paused ? '계속' : '멈춤';
  pause.setAttribute('aria-pressed', String(S.paused));
}

// ───── 행동 단추와 안내
function hintText() {
  const g = S.game;
  if (warnText) return warnText;
  if (S.merge) return '조합할 유닛을 누르세요. 누른 자리에 다음 등급 유닛이 나옵니다.';
  if (S.moving) return '옮길 자리를 누르세요. 유닛이 있으면 서로 바뀝니다.';
  const full = g.units.length >= SLOTS.length;
  if (g.draws > 0 && full) return '자리가 없습니다. 조합해서 자리를 만드세요.';
  if (g.phase === 'wave') return '전투 중에도 뽑기, 조합, 강화를 할 수 있습니다.';
  if (g.draws > 0 && !g.units.length) return `뽑기를 눌러 유닛 ${g.draws}마리를 뽑으세요.`;
  if (g.draws > 0) return `뽑기가 ${g.draws}번 남았습니다.`;
  if (core.mergeGroups(g).length) return '조합할 수 있는 묶음이 있습니다.';
  return '준비가 끝났으면 라운드를 시작하세요.';
}

function renderActions() {
  const g = S.game;
  const canDraw = core.canDraw(g);
  $('#draw-count').textContent = String(g.draws);
  $('#btn-draw').disabled = !canDraw;
  $('#btn-draw-all').disabled = !canDraw || g.draws < 2;
  const epic = $('#btn-epic');
  epic.disabled = !core.canDrawEpic(g);
  epic.setAttribute('aria-label', `에픽 유닛 뽑기. 루비 ${EPIC_DRAW_COST}개가 든다. 가진 루비 ${g.rubies}개`);
  const groups = core.mergeGroups(g).length;
  const merge = $('#btn-merge');
  merge.disabled = !groups && !S.merge;
  merge.setAttribute('aria-pressed', String(!!S.merge));
  put(merge, S.merge ? '조합 닫기' : '조합', groups && !S.merge ? h('span', { class: 'badge', text: String(groups) }) : '');
  const wave = $('#btn-wave');
  wave.disabled = g.phase !== 'prep';
  wave.textContent = g.phase === 'wave' ? '전투 중' : '라운드 시작';
  const hint = $('#hint');
  hint.textContent = hintText();
  hint.classList.toggle('is-warn', !!warnText);
}

// ───── 옆 패널
function renderEnemy() {
  const g = S.game;
  const setup = roundSetup(g.round);
  const boss = setup.boss;
  const card = $('#enemy-card');
  card.toggleAttribute('data-boss', !!boss);
  // 보스 라운드에는 보스만 온다.
  put(card,
    enemyCanvas(boss ? boss.look : setup.look, 64),
    h('div', {},
      h('p', { class: 'enemy__name', text: boss ? `${g.round}라운드 · 보스 ${boss.name}` : `${g.round}라운드 · ${setup.name}` }),
      h('p', { class: 'enemy__stat', text: boss ? `1마리 · 체력 ${boss.hp}` : `${setup.count}마리 · 체력 ${setup.hp}` }),
    ),
  );
}

function unitBlock(def, size) {
  const grade = GRADES[def.grade];
  const family = familyOf(def.family);
  return h('div', { class: 'unit' },
    unitCanvas(def.id, size),
    h('div', {},
      h('p', { class: 'unit__name', text: def.name }),
      h('p', { class: 'chips' },
        h('span', { class: 'chip', style: { color: grade.color }, text: grade.name }),
        h('span', { class: 'chip', style: { color: family.color }, text: family.name }),
      ),
    ),
  );
}

function unitStats(def, boost = 1, haste = 0) {
  return h('dl', { class: 'stats' },
    h('div', { class: 'stat' }, h('dt', { text: '공격력' }), h('dd', {}, fmt(def.atk * boost), boost > 1 ? h('small', { text: `+${Math.round((boost - 1) * 100)}%` }) : null)),
    h('div', { class: 'stat' }, h('dt', { text: '공격 간격' }), h('dd', {}, `${Math.round((def.interval / (1 + haste)) * 100) / 100}초`, haste > 0 ? h('small', { text: '향기' }) : null)),
    h('div', { class: 'stat' }, h('dt', { text: '사거리' }), h('dd', { text: `${def.range}칸` })),
  );
}

const traitLine = (def) => h('p', { class: 'trait' }, h('b', { text: TRAIT_NAMES[def.trait.kind] }), def.desc);

function renderDetail() {
  const g = S.game;
  const card = $('#detail-card');
  if (S.merge) {
    const groups = core.mergeGroups(g);
    put(card,
      h('p', { class: 'card__title', text: `조합 · ${mergeRuleText()}` }),
      h('p', { class: 'note', text: '전장에서 조합할 유닛을 누르세요. 누른 유닛의 자리에 다음 등급 유닛 1마리가 무작위로 나옵니다.' }),
      h('ul', { class: 'groups', 'aria-label': '조합할 수 있는 유닛' },
        groups.map((gr) => h('li', { class: 'group' },
          h('i', { class: 'group__dot', style: { background: GRADES[gr.grade].color } }),
          groupLabel(gr),
          h('span', { class: 'group__count' }, `${gr.uids.length}마리 → `, h('b', { style: { color: GRADES[gr.grade + 1].color }, text: gradeName(gr.grade + 1) })))),
        groups.length ? null : h('li', { class: 'note', text: '조합할 수 있는 유닛이 없습니다.' }),
      ),
      S.lastMerged ? h('p', { class: 'note', text: `방금 얻은 유닛: ${unitLabel(UNITS[S.lastMerged])}` }) : null,
      h('div', { class: 'detail__buttons' },
        h('button', { type: 'button', class: 'btn', dataset: { key: 'merge-close' }, onclick: () => setMerge(false) }, '닫기'),
      ),
    );
    return;
  }
  const unit = S.selected != null ? core.unitById(g, S.selected) : null;
  if (unit) {
    const def = core.defOf(unit);
    put(card, 
      unitBlock(def, 72),
      unitStats(def, core.boostOf(g, def.family), unit.haste),
      traitLine(def),
      h('p', { class: 'note', text: sameText(def) }),
      h('div', { class: 'detail__buttons' },
        h('button', { type: 'button', class: 'btn', dataset: { key: 'move' }, 'aria-pressed': String(S.moving), onclick: toggleMoving }, S.moving ? '옮기기 취소' : '자리 옮기기'),
        h('button', { type: 'button', class: 'btn btn--ghost', dataset: { key: 'unselect' }, onclick: () => select(null) }, '선택 풀기'),
      ),
    );
    return;
  }
  put(card, 
    h('p', { class: 'card__title', text: '하는 법' }),
    h('ul', { class: 'guide' },
      h('li', { text: `${mergeRuleText()}를 조합하면 다음 등급 1마리가 무작위로 나온다.` }),
      h('li', { text: '적을 처치해 얻은 골드로 계열을 강화한다.' }),
      h('li', { text: `${BOSS_EVERY}라운드마다 보스 1마리만 온다. 처치하면 골드 ${BOSS_GOLD}, 놓치면 목숨 −${BOSS_LIVES}.` }),
      h('li', { text: '유닛을 누르면 능력과 사거리가 보인다.' }),
    ),
  );
}

// 같은 유닛이 몇 마리인지와 조합까지 남은 수
function sameText(def) {
  const n = countKinds().get(def.id) ?? 0;
  if (def.grade >= GRADES.length - 1) return `같은 유닛 ${n}마리. 레전드는 조합하지 않습니다.`;
  if (S.game.mergeRule === 'family') return `같은 유닛 ${n}마리.`;
  return n >= MERGE_COUNT ? `같은 유닛 ${n}마리. 조합할 수 있습니다.` : `같은 유닛 ${n}마리. ${MERGE_COUNT - n}마리 더 모이면 조합할 수 있습니다.`;
}

// 가진 유닛을 등급(세로)과 갈래(가로)의 표로 세어 보여 준다. 조합할 수 있는 칸은 금색이다.
function renderRoster() {
  const g = S.game;
  const counts = countKinds();
  const ready = readyKinds();
  const grades = GRADES.map((_, i) => i).filter((i) => i === 0 || UNIT_LIST.some((u) => u.grade === i && counts.get(u.id)));
  const cells = [h('span', {}), ...FAMILIES.map((f) => h('span', { class: 'roster__family', style: { color: f.color }, text: f.name }))];
  for (const gi of grades) {
    cells.push(h('span', { class: 'roster__grade', style: { color: GRADES[gi].color }, text: GRADES[gi].name }));
    for (const u of gradeRow(gi)) {
      const n = u ? counts.get(u.id) ?? 0 : 0;
      if (!n) {
        cells.push(h('span', { class: 'roster__none' }));
        continue;
      }
      const can = ready.has(u.id);
      cells.push(h('button', {
        type: 'button', class: 'roster__unit', dataset: { key: `roster:${u.id}` }, 'data-ready': can, 'aria-pressed': String(S.selected != null && core.unitById(g, S.selected)?.id === u.id),
        'aria-label': `${unitLabel(u)} ${n}마리${can ? ', 조합할 수 있음' : ''}`, title: u.name, onclick: () => pickKind(u.id),
      }, figureCanvas(u.id, 26), h('b', { text: String(n) })));
    }
  }
  stage.dataset.rows = String(grades.length); // 표가 길어지면 칸을 낮춰 유닛 정보의 자리를 남긴다
  put($('#roster-card'),
    h('p', { class: 'card__title' }, '가진 유닛', h('span', { text: `${g.units.length}마리 · 자리 ${SLOTS.length}곳` })),
    h('div', { class: 'roster__grid', role: 'group', 'aria-label': '가진 유닛. 세로는 등급, 가로는 갈래' }, cells),
  );
}

// 표에서 유닛 종류를 누르면: 조합할 수 있으면 조합을 열고, 아니면 그 유닛을 고른다.
function pickKind(id) {
  if (!active()) return;
  const units = S.game.units.filter((u) => u.id === id);
  if (!units.length) return;
  if (S.merge) return;
  if (core.mergeGroups(S.game).some((gr) => gr.uids.includes(units[0].uid))) {
    setMerge(true);
    return;
  }
  // 같은 종류가 여럿이면 누를 때마다 다음 유닛으로 넘어간다.
  const at = units.findIndex((u) => u.uid === S.selected);
  S.selected = units[(at + 1) % units.length].uid;
  S.moving = false;
  renderAll();
}

function renderUpgrades() {
  const g = S.game;
  const card = $('#upgrade-card');
  if (!card.childElementCount) {
    card.append(
      h('p', { class: 'card__title', text: '계열 강화' }),
      ...FAMILIES.map((f) => h('button', { type: 'button', class: 'up', dataset: { family: f.id, key: `up:${f.id}` }, onclick: () => doUpgrade(f.id) },
        h('i', { class: `up__mark up__mark--${f.id}`, style: { background: f.color } }),
        h('span', { class: 'up__name' }),
        h('span', { class: 'up__cost' }),
      )),
    );
  }
  for (const f of FAMILIES) {
    const btn = card.querySelector(`[data-family="${f.id}"]`);
    const level = g.upgrades[f.id];
    const maxed = level >= UPGRADE_MAX;
    const cost = core.upgradeCostOf(g, f.id);
    const count = g.units.filter((u) => core.defOf(u).family === f.id).length;
    put(btn.querySelector('.up__name'), f.name, h('small', { text: `공격 +${Math.round(level * UPGRADE_STEP * 100)}%` }));
    put(btn.querySelector('.up__cost'), maxed ? '끝' : h('i', { class: 'coin' }), maxed ? '' : String(cost));
    btn.disabled = !core.canUpgrade(g, f.id);
    btn.setAttribute('aria-label', `${f.name} 강화. 지금 공격 +${Math.round(level * UPGRADE_STEP * 100)}%, 가진 유닛 ${count}마리. ${maxed ? '더 올릴 수 없음' : `${cost}골드`}`);
  }
}

// ───── 전장의 칸(단추)
function buildCells() {
  const order = [...SLOTS].sort(bySlotOrder);
  $('#cells').replaceChildren(...order.map((i) => h('button', { type: 'button', class: 'cell', tabindex: '-1', dataset: { slot: String(i), key: `cell:${i}` }, onclick: () => onCell(i), onfocus: () => { S.focusSlot = i; pointAt(i); }, onpointerenter: () => pointAt(i), onpointerleave: () => pointAt(null) })));
}

// 조합 중에 가리킨 자리. 그 유닛과 함께 재료가 될 유닛을 전장에 표시한다.
function pointAt(slot) {
  if (!S.merge || !S.game) return;
  const uid = slot == null ? null : core.unitAt(S.game, slot)?.uid ?? null;
  if (S.merge.hover === uid) return;
  S.merge.hover = uid;
  drawField();
}

// 단추를 캔버스에 그린 자리 위에 놓는다.
function placeCells() {
  const c = field.cell;
  for (const el of $('#cells').children) {
    const slot = Number(el.dataset.slot);
    el.style.left = `${field.ox + slotX(slot) * c}px`;
    el.style.top = `${field.oy + slotY(slot) * c}px`;
    el.style.width = `${c}px`;
    el.style.height = `${c}px`;
  }
}

function renderCells() {
  const g = S.game;
  const bySlot = new Map(g.units.map((u) => [u.slot, u]));
  if (!bySlot.has(S.focusSlot) && g.units.length && document.activeElement?.dataset?.slot == null) S.focusSlot = g.units[0].slot;
  for (const el of $('#cells').children) {
    const slot = Number(el.dataset.slot);
    const unit = bySlot.get(slot);
    const where = `${slotLand(slot).name} 땅 ${slotPlace(slot).row + 1}행 ${slotPlace(slot).col + 1}열`;
    let label = `${where}, 빈 자리`;
    if (unit) {
      const def = core.defOf(unit);
      label = `${where}, ${unitLabel(def)}`;
      if (S.selected === unit.uid) label += ', 고름';
      if (S.merge && core.mergeMates(g, unit.uid)) label += ', 누르면 이 자리에서 조합';
    }
    el.setAttribute('aria-label', label);
    el.tabIndex = slot === S.focusSlot ? 0 : -1;
  }
}

// 다시 그린 뒤에도 초점이 같은 단추에 남게 한다.
function keepFocus(render) {
  const active = document.activeElement;
  const key = active && stage.contains(active) ? active.dataset?.key : null;
  const had = active && stage.contains(active) && active !== stage;
  render();
  // 눌렀던 단추가 꺼지면 초점이 사라지므로 켜져 있는 단추로 옮긴다.
  const now = document.activeElement;
  if (!had || (now && now !== document.body && stage.contains(now) && !now.disabled)) return;
  const again = key ? stage.querySelector(`[data-key="${key}"]:not(:disabled)`) : null;
  (again ?? $('#action-buttons button:not(:disabled)') ?? stage).focus?.();
}

function renderAll() {
  if (!S.game) return;
  // 세로 배치에서는 가진 유닛 표와 유닛 정보가 같은 자리를 번갈아 쓴다.
  stage.dataset.focus = S.merge || S.selected != null ? 'unit' : 'roster';
  keepFocus(() => {
    renderTop();
    renderActions();
    renderEnemy();
    renderRoster();
    renderDetail();
    renderUpgrades();
    renderCells();
  });
  drawField();
  kick();
}

// ───── 효과
function addEffect(effect) {
  if (S.effects.length > 500) S.effects.splice(0, 100);
  S.effects.push({ t0: S.clock, seed: Math.random() * 100, ...effect });
}

function popAt(slot, color) {
  addEffect({ type: 'pop', x: slotX(slot), y: slotY(slot), color, dur: 0.5 });
}

function bornFx(unit) {
  S.fx.set(unit.uid, { born: S.clock, kick: -9, kx: 0, ky: 0 });
  popAt(unit.slot, GRADES[core.defOf(unit).grade].color);
}

// 계산이 내놓은 일을 화면에 옮긴다. 라운드가 바뀌거나 끝났으면 그 일을 돌려준다.
function handle(events) {
  let hud = false;
  let turn = null;
  let roundRuby = 0;
  const reduced = motion.matches;
  for (const ev of events) {
    if (ev.type === 'shot') {
      addEffect({ type: 'shot', line: ev.line, x0: ev.x0, y0: ev.y0, x1: ev.x1, y1: ev.y1, crit: ev.crit, radius: ev.radius, points: ev.points, dur: shotDuration(ev.line) });
      const fx = S.fx.get(ev.uid) ?? { born: -9 };
      const d = Math.hypot(ev.x1 - ev.x0, ev.y1 - ev.y0) || 1;
      S.fx.set(ev.uid, { ...fx, kick: S.clock, kx: (ev.x1 - ev.x0) / d, ky: (ev.y1 - ev.y0) / d });
      if (ev.crit && !reduced) addEffect({ type: 'text', x: ev.x1, y: ev.y1, text: `${fmt(ev.dealt)}!`, color: '#ffe24d', size: 0.3, dur: 0.6 });
      if (ev.stun && !reduced) addEffect({ type: 'text', x: ev.x1, y: ev.y1, text: '멈춤', color: '#fff0d0', size: 0.24, dur: 0.6 });
    } else if (ev.type === 'kill') {
      hud = true;
      const setup = roundSetup(ev.round); // 처리할 때는 이미 다음 라운드일 수 있다
      if (!reduced) addEffect({ type: 'puff', x: ev.x, y: ev.y, color: ev.boss ? setup.boss.color : setup.color, size: ev.boss ? 1.8 : 1, dur: ev.boss ? 0.5 : 0.35 });
      if (ev.boss) say(`보스를 처치했습니다. 골드 ${BOSS_GOLD}을 얻었습니다.`);
    } else if (ev.type === 'ruby') {
      hud = true;
      roundRuby = ev.amount;
    } else if (ev.type === 'leak') {
      hud = true;
      addEffect({ type: 'leak', dur: 0.6 });
      if (ev.boss) toast(`보스를 놓쳤습니다 · 목숨 −${ev.cost}`);
      say(`${ev.boss ? '보스가' : '적이'} 길 끝을 통과했습니다. 남은 목숨 ${ev.lives}`);
    } else if (ev.type === 'spawn') {
      hud = true;
      if (ev.boss) {
        const boss = roundSetup(ev.round).boss;
        toast(`보스 · ${boss.name}`);
        say(`보스 ${boss.name}이(가) 나타났습니다. 체력 ${boss.hp}.`);
      }
    }
    else if (ev.type === 'round' || ev.type === 'over' || ev.type === 'clear') turn = ev;
  }
  if (turn) onTurn(turn, roundRuby);
  else if (hud) {
    renderTop();
    keepFocus(() => {
      renderActions();
      renderUpgrades();
    });
  }
}

function onTurn(ev, roundRuby = 0) {
  const g = S.game;
  S.paused = false;
  if (ev.type === 'round') {
    const last = g.last;
    const gain = `${last.bossKilled ? `골드 +${BOSS_GOLD} · ` : ''}뽑기 +${ev.draws}${roundRuby ? ` · 루비 +${roundRuby}` : ''}`;
    const text = last.bossKilled ? `보스를 처치했습니다 · ${gain}` : last.leaked ? `${last.round}라운드에서 ${last.leaked}마리를 놓쳤습니다 · ${gain}` : `${last.round}라운드를 막았습니다 · ${gain}`;
    toast(text);
    say(`${text}. ${g.round}라운드 준비.`);
    post('change', g.round);
    save();
    renderAll();
    return;
  }
  S.ended = ev.type;
  S.merge = null;
  S.moving = false;
  const reached = ev.type === 'clear' ? TOTAL_ROUNDS : g.round;
  if (!testMode && reached > S.best) {
    S.best = reached;
    writeStore(BEST_KEY, S.best);
  }
  save();
  renderAll();
  showEnd();
}

function showEnd() {
  const g = S.game;
  const el = $('#screen-over');
  el.dataset.kind = S.ended;
  if (S.ended === 'clear') {
    $('#over-title').textContent = '모두 막았습니다';
    $('#over-text').textContent = `${TOTAL_ROUNDS}라운드를 남은 목숨 ${g.lives}개로 끝냈습니다.`;
  } else {
    $('#over-title').textContent = '게임 오버';
    $('#over-text').textContent = `${g.round}라운드에서 목숨 ${LIVES}개를 모두 잃었습니다.`;
  }
  $('#over-best').textContent = S.best ? `최고 기록 ${S.best}라운드 · 조합 ${g.totals.merges}번 · 처치 ${g.totals.kills}마리` : `조합 ${g.totals.merges}번 · 처치 ${g.totals.kills}마리`;
  el.hidden = false;
  say(`${$('#over-title').textContent}. ${$('#over-text').textContent}`);
  $('#btn-again').focus();
}

// ───── 진행
let raf = 0;
let last = 0;
let inView = true;
const visible = () => inView && !document.hidden;

function stepView(dt, forced) {
  S.clock += dt;
  if (S.screen === 'play' && S.game.phase === 'wave' && (forced || !S.paused)) {
    const events = [];
    core.step(S.game, dt * (forced ? 1 : S.speed), events);
    handle(events);
  }
  if (S.effects.length) S.effects = S.effects.filter((f) => S.clock - f.t0 < f.dur);
}

function busy() {
  if (S.screen !== 'play' || !S.game) return false;
  if (S.game.phase === 'wave' && !S.paused) return true;
  if (S.effects.length) return true;
  if (motion.matches) return false;
  if (S.merge) return true; // 고를 수 있는 유닛의 테두리가 깜빡인다
  for (const fx of S.fx.values()) if (S.clock - fx.born < 0.4 || S.clock - fx.kick < 0.2) return true;
  return false;
}

function frame(now) {
  raf = 0;
  if (!visible() || S.held) return;
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  stepView(dt, false);
  drawField();
  if (busy()) raf = window.requestAnimationFrame(frame);
}

function kick() {
  if (!raf && visible() && !S.held && busy()) {
    last = performance.now();
    raf = window.requestAnimationFrame(frame);
  }
}

// ───── 조작
function newGame(seed) {
  S.game = core.createGame(seed ?? urlSeed ?? newSeed());
  S.ended = null;
  S.selected = null;
  S.moving = false;
  S.merge = null;
  S.lastMerged = null;
  S.paused = false;
  S.effects = [];
  S.fx = new Map();
  S.focusSlot = SLOTS[0];
  $('#screen-over').hidden = true;
}

function start() {
  if (S.screen !== 'title') return false;
  if (!S.game) newGame();
  S.screen = 'play';
  stage.dataset.screen = 'play';
  $('#screen-title').hidden = true;
  layout();
  renderAll();
  if (S.ended) showEnd();
  else ($('#btn-draw:not(:disabled)') ?? $('#btn-wave')).focus();
  return true;
}

function restart() {
  closeModal();
  newGame();
  if (!testMode) writeStore(SAVE_KEY, null);
  post('change', 1);
  save();
  renderAll();
  say('처음부터 다시 시작합니다. 1라운드 준비.');
  ($('#btn-draw:not(:disabled)') ?? $('#btn-wave')).focus();
}

const active = () => S.screen === 'play' && !S.ended;

function select(uid) {
  S.selected = uid;
  S.moving = false;
  renderAll();
}

function toggleMoving() {
  if (S.selected == null) return;
  S.moving = !S.moving;
  renderAll();
}

function drawOne() {
  if (!active()) return null;
  if (!core.canDraw(S.game)) {
    if (S.game.draws > 0) warn('자리가 없습니다. 조합해서 자리를 만드세요.');
    return null;
  }
  const unit = core.drawUnit(S.game);
  bornFx(unit);
  if (!S.merge) {
    S.selected = null; // 가진 유닛 표가 가려지지 않게 선택을 푼다
    S.moving = false;
  }
  S.focusSlot = unit.slot;
  save();
  const def = core.defOf(unit);
  const same = countKinds().get(unit.id);
  toast(same > 1 ? `${def.name} · 같은 유닛 ${same}마리` : `${def.name} · ${gradeName(def.grade)} ${familyName(def.family)}`);
  renderAll();
  say(`뽑은 유닛: ${unitLabel(def)}. 같은 유닛 ${same}마리. 남은 뽑기 ${S.game.draws}`);
  return unit;
}

function drawAll() {
  if (!active()) return 0;
  let n = 0;
  let unit = null;
  while (core.canDraw(S.game)) {
    unit = core.drawUnit(S.game);
    bornFx(unit);
    n += 1;
  }
  if (!n) return 0;
  if (!S.merge) S.selected = null;
  save();
  const groups = core.mergeGroups(S.game).length;
  toast(groups ? `${n}마리를 뽑았습니다 · 조합할 묶음 ${groups}개` : `${n}마리를 뽑았습니다`);
  renderAll();
  say(`유닛 ${n}마리를 뽑았습니다. 조합할 수 있는 묶음 ${groups}개.`);
  return n;
}

// 루비 1개로 에픽 유닛 하나를 무작위로 뽑는다.
function drawEpic() {
  if (!active()) return null;
  if (!core.canDrawEpic(S.game)) {
    warn(S.game.rubies < EPIC_DRAW_COST ? `루비가 없습니다. 에픽 뽑기는 루비 ${EPIC_DRAW_COST}개.` : '자리가 없습니다. 조합해서 자리를 만드세요.');
    return null;
  }
  const unit = core.drawEpic(S.game);
  bornFx(unit);
  if (!S.merge) {
    S.selected = null;
    S.moving = false;
  }
  S.focusSlot = unit.slot;
  save();
  const def = core.defOf(unit);
  toast(`${def.name} · ${gradeName(def.grade)} ${familyName(def.family)}`);
  renderAll();
  say(`루비로 뽑은 유닛: ${unitLabel(def)}. 남은 루비 ${S.game.rubies}개`);
  return unit;
}

function setMerge(on) {
  if (!active()) return;
  if (on && !core.mergeGroups(S.game).length) {
    warn(`${mergeRuleText()}가 있어야 조합할 수 있습니다.`);
    return;
  }
  S.merge = on ? { hover: null, fresh: null } : null;
  S.selected = null;
  S.moving = false;
  if (on) S.lastMerged = null;
  renderAll();
  if (on) say('조합. 전장에서 조합할 유닛을 누르세요. 누른 자리에 다음 등급 유닛이 나옵니다.');
}

// uid 유닛의 자리에서 조합한다. uids 를 주면 그 셋을 재료로 쓰고, 주지 않으면 같은 유닛 가운데 둘을 알아서 고른다.
function mergeHere(uid, uids) {
  if (!active()) return null;
  const unit = uids ? core.mergeUnits(S.game, [...uids], uid) : core.mergeAt(S.game, uid);
  if (!unit) return null;
  for (const id of S.fx.keys()) if (!core.unitById(S.game, id)) S.fx.delete(id);
  bornFx(unit);
  S.lastMerged = unit.id;
  S.selected = null;
  S.focusSlot = unit.slot;
  if (S.merge) {
    S.merge.hover = null;
    S.merge.fresh = unit.uid; // 방금 얻은 유닛은 흐리게 하지 않는다
    if (!core.mergeGroups(S.game).length) S.merge = null; // 더 조합할 유닛이 없으면 닫는다
  }
  save();
  const def = core.defOf(unit);
  toast(`${def.name} · ${gradeName(def.grade)} ${familyName(def.family)}`);
  renderAll();
  say(`조합 결과: ${unitLabel(def)}`);
  return unit;
}

function doUpgrade(family) {
  if (!active()) return false;
  if (!core.upgrade(S.game, family)) {
    if (S.game.upgrades[family] < UPGRADE_MAX) warn(`골드가 모자랍니다. ${familyName(family)} 강화는 ${core.upgradeCostOf(S.game, family)}골드.`);
    return false;
  }
  for (const u of S.game.units) if (core.defOf(u).family === family) popAt(u.slot, familyOf(family).color);
  save();
  renderAll();
  say(`${familyName(family)} 강화. 공격 +${Math.round(S.game.upgrades[family] * UPGRADE_STEP * 100)}%`);
  return true;
}

function onCell(slot) {
  if (!active()) return;
  const g = S.game;
  const unit = core.unitAt(g, slot);
  S.focusSlot = slot;
  if (S.merge) {
    if (!unit) return;
    if (!mergeHere(unit.uid)) warn(`${mergeRuleText()}가 있어야 조합할 수 있습니다.`);
    return;
  }
  if (S.moving && S.selected != null) {
    if (unit?.uid !== S.selected) {
      core.moveUnit(g, S.selected, slot);
      save();
    }
    S.moving = false;
    renderAll();
    return;
  }
  if (unit && S.selected != null && unit.uid !== S.selected) {
    // 유닛을 고른 채로 다른 유닛을 누르면 둘의 자리가 바뀐다.
    core.moveUnit(g, S.selected, slot);
    S.selected = null;
    save();
  } else if (unit) S.selected = S.selected === unit.uid ? null : unit.uid;
  else if (S.selected != null) {
    // 빈 자리로 옮기고 나면 선택을 푼다.
    core.moveUnit(g, S.selected, slot);
    S.selected = null;
    save();
  }
  renderAll();
}

function startRound() {
  if (!active() || S.game.phase !== 'prep') return false;
  if (!S.game.units.length) {
    warn('유닛이 없습니다. 먼저 뽑기를 누르세요.');
    return false;
  }
  if (!core.startWave(S.game)) return false;
  S.paused = false;
  const setup = roundSetup(S.game.round);
  toast(setup.boss ? `${S.game.round}라운드 · 보스 ${setup.boss.name}` : `${S.game.round}라운드 · ${setup.name}`);
  say(setup.boss ? `${S.game.round}라운드 시작. 보스 ${setup.boss.name} 1마리, 체력 ${setup.boss.hp}.` : `${S.game.round}라운드 시작. ${setup.name} ${setup.count}마리, 체력 ${setup.hp}.`);
  renderAll();
  return true;
}

function setSpeed(n) {
  S.speed = n === 4 ? 4 : n === 2 ? 2 : 1;
  if (S.game) renderTop();
}

function setPaused(on) {
  S.paused = !!on;
  if (S.game) renderTop();
  kick();
}

// ───── 창
const modal = $('#modal');
let modalReturn = null;
function openModal(title, body, actions, wide = false) {
  modalReturn = document.activeElement;
  $('#modal-title').textContent = title;
  $('#modal-body').replaceChildren(...body);
  $('#modal-actions').replaceChildren(...actions);
  $('#modal-box').classList.toggle('modal__box--wide', wide);
  modal.hidden = false;
  $('#modal-actions button')?.focus();
}
function closeModal() {
  if (modal.hidden) return;
  modal.hidden = true;
  if (modalReturn && stage.contains(modalReturn)) modalReturn.focus?.();
  modalReturn = null;
}

function openHelp() {
  openModal('도움말', [
    h('ul', {},
      h('li', { text: `라운드마다 적 ${ENEMIES_PER_ROUND}마리가 한 줄로 길을 따라옵니다. 적을 놓치면 목숨이 1 깎이고, 목숨 ${LIVES}개를 모두 잃으면 게임 오버입니다. 게임 오버가 되면 1라운드부터 다시 합니다.` }),
      h('li', { text: `${BOSS_EVERY}라운드마다 다른 적 없이 보스 1마리만 옵니다. 보스는 다른 적보다 느리고 체력이 많습니다. 처치하면 골드 ${BOSS_GOLD}을 얻고, 놓치면 목숨이 ${BOSS_LIVES} 깎입니다.` }),
      h('li', { text: '유닛은 네모난 땅 아홉 곳에 섭니다. 바깥 여덟 곳은 6마리, 가운데는 4마리가 설 수 있고 적은 땅 사이의 길로 지나갑니다.' }),
      h('li', { text: `처음에 ${FIRST_DRAWS}번을 뽑고, 라운드가 끝날 때마다 뽑기를 ${DRAWS_PER_ROUND}번, 보스 라운드 뒤에는 ${DRAWS_AFTER_BOSS}번 받습니다. 일반이 가장 많이 나오고 더 높은 등급이 나오기도 합니다. 쓰지 않은 뽑기는 남습니다.` }),
      h('li', { text: `루비 ${EPIC_DRAW_COST}개로 에픽 유닛 1마리를 무작위로 뽑을 수 있습니다. 루비는 10라운드부터 5라운드마다 그 라운드가 끝나면 ${Math.min(...Object.values(RUBY_REWARDS))}~${Math.max(...Object.values(RUBY_REWARDS))}개를 얻습니다.` }),
      h('li', { text: `"조합"을 누른 뒤 ${mergeRuleText()} 가운데 하나를 누르면 그 자리에 다음 등급 유닛 1마리가 무작위로 나옵니다. 등급은 일반, 레어, 에픽, 유니크, 레전드 순서입니다.` }),
      h('li', { text: `적을 처치하면 골드를 얻고, 골드로 정령형, 동물형, 식물형 가운데 한 계열의 공격력을 ${Math.round(UPGRADE_STEP * 100)}%씩 올립니다.` }),
      h('li', { text: '유닛은 뽑으면 알아서 자리를 잡습니다. 유닛을 누른 뒤 빈 자리를 누르면 그 자리로 옮기고, 다른 유닛을 누르면 둘의 자리가 바뀝니다.' }),
      h('li', { text: '키보드: D 뽑기, A 모두 뽑기, E 에픽 뽑기, C 조합, R 라운드 시작, 1·2·3 계열 강화, M 자리 옮기기, P 멈춤, Esc 닫기. 전장 안에서는 방향키로 자리를 옮깁니다.' }),
      h('li', { text: testMode ? '지금은 진행이 저장되지 않습니다.' : '준비 단계의 진행은 이 브라우저에 저장됩니다.' }),
    ),
  ], [h('button', { type: 'button', class: 'btn btn--primary', onclick: closeModal }, '닫기')]);
}

function openBook(startId) {
  let current = startId ?? (S.selected != null && S.game ? core.unitById(S.game, S.selected)?.id : null) ?? UNIT_LIST[0].id;
  const side = h('div', { class: 'book__side' });
  const buttons = new Map();
  const show = (id) => {
    current = id;
    const def = UNITS[id];
    for (const [key, el] of buttons) el.setAttribute('aria-pressed', String(key === id));
    put(side, unitBlock(def, 56), unitStats(def), traitLine(def), h('p', { class: 'note', text: `${familyName(def.family)}: ${familyOf(def.family).note}.` }));
  };
  const grid = h('div', { class: 'book__grid' }, h('span', {}), LINE_LABELS.map((label) => h('span', { class: 'book__head', text: label })));
  GRADES.forEach((grade, g) => {
    grid.append(h('span', { class: 'book__grade', style: { color: grade.color }, text: grade.name }));
    for (const u of gradeRow(g)) {
      if (!u) {
        grid.append(h('span', {})); // 이 등급에는 없는 갈래
        continue;
      }
      const btn = h('button', { type: 'button', class: 'book__unit', 'aria-label': unitLabel(u), 'aria-pressed': 'false', onclick: () => show(u.id) }, unitCanvas(u.id, 52));
      buttons.set(u.id, btn);
      grid.append(btn);
    }
  });
  show(current);
  openModal(`도감 · 유닛 ${UNIT_LIST.length}종`, [h('div', { class: 'book' }, grid, side)], [h('button', { type: 'button', class: 'btn btn--primary', onclick: closeModal }, '닫기')], true);
}

function askReset() {
  openModal('처음부터 다시 시작할까요?', [h('p', { text: '지금까지 모은 유닛과 골드, 라운드 진행이 사라집니다.' })], [
    h('button', { type: 'button', class: 'btn', onclick: restart }, '다시 시작'),
    h('button', { type: 'button', class: 'btn btn--primary', onclick: closeModal }, '취소'),
  ]);
}

// ───── 입력
$('#btn-start').addEventListener('click', start);
$('#title-open').href = window.location.href;
$('#btn-draw').addEventListener('click', drawOne);
$('#btn-draw-all').addEventListener('click', drawAll);
$('#btn-epic').addEventListener('click', drawEpic);
$('#btn-merge').addEventListener('click', () => setMerge(!S.merge));
$('#btn-wave').addEventListener('click', startRound);
$('#btn-speed-1').addEventListener('click', () => setSpeed(1));
$('#btn-speed-2').addEventListener('click', () => setSpeed(2));
$('#btn-speed-4').addEventListener('click', () => setSpeed(4));
$('#btn-pause').addEventListener('click', () => setPaused(!S.paused));
$('#btn-book').addEventListener('click', () => openBook());
$('#btn-help').addEventListener('click', openHelp);
$('#btn-reset').addEventListener('click', askReset);
$('#btn-again').addEventListener('click', restart);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

// 유닛을 고른 채로 다른 단추를 누르면 선택이 풀린다. 전장의 자리, 유닛 정보, 가진 유닛 표의 단추는 빼고다.
function dropSelection() {
  if (S.selected == null || S.screen !== 'play') return;
  S.selected = null;
  S.moving = false;
  renderAll();
}
stage.addEventListener('click', (e) => {
  const button = e.target.closest?.('button');
  if (button && !button.closest('#cells, #detail-card, #roster-card')) dropSelection();
}, true);

const SHORTCUTS = {
  d: drawOne,
  a: drawAll,
  e: drawEpic,
  c: () => setMerge(!S.merge),
  r: startRound,
  m: toggleMoving,
  p: () => setPaused(!S.paused),
  1: () => doUpgrade('spirit'),
  2: () => doUpgrade('beast'),
  3: () => doUpgrade('plant'),
};

// 초점이 게임 밖의 다른 요소에 있을 때는 건드리지 않는다.
document.addEventListener('keydown', (e) => {
  if (e.target !== document.body && !stage.contains(e.target)) return;
  if (e.key === 'Escape') {
    if (!modal.hidden) closeModal();
    else if (S.merge) setMerge(false);
    else if (S.moving || S.selected != null) select(null);
    return;
  }
  if (!modal.hidden) return;
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (e.key === ' ' && e.target.tagName !== 'BUTTON') e.preventDefault();
  if (['PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) e.preventDefault();
  const dir = arrows[e.key];
  if (dir) {
    // 방향키는 같은 묶음 안의 단추를 오간다. 바깥 페이지를 스크롤하지 않는다.
    e.preventDefault();
    const group = e.target.closest?.('.cells, .actions__row, .top__buttons, .groups, .upgrades, .detail__buttons');
    if (!group) return;
    const items = [...group.querySelectorAll('button:not(:disabled)')];
    const cur = e.target.getBoundingClientRect();
    const cx = cur.left + cur.width / 2;
    const cy = cur.top + cur.height / 2;
    let best = null;
    for (const el of items) {
      if (el === e.target) continue;
      const r = el.getBoundingClientRect();
      const dx = r.left + r.width / 2 - cx;
      const dy = r.top + r.height / 2 - cy;
      const along = dx * dir[0] + dy * dir[1];
      const across = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
      if (along < 4) continue;
      const score = along + across * 3;
      if (!best || score < best.score) best = { el, score };
    }
    best?.el.focus();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || !active()) return;
  const run = SHORTCUTS[e.key.toLowerCase()];
  if (run) {
    e.preventDefault();
    if (run !== toggleMoving) dropSelection();
    run();
  }
});

// 화면에 보이지 않으면 진행과 움직임을 멈춘다.
document.addEventListener('visibilitychange', kick);
if ('IntersectionObserver' in window) {
  new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting;
    kick();
  }).observe(stage);
}
if ('ResizeObserver' in window) new ResizeObserver(layout).observe(stage);
else window.addEventListener('resize', layout);
motion.addEventListener?.('change', () => {
  drawField();
  kick();
});

// ───── 시작
buildCells();
S.best = testMode ? 0 : Number(readStore(BEST_KEY)) || 0;
if (!testMode) {
  const saved = core.restore(readStore(SAVE_KEY));
  if (saved) {
    newGame(saved.seed);
    S.game = saved;
    $('#btn-start').textContent = `이어 하기 · 라운드 ${saved.round}`;
  }
}
if (urlRound !== null && urlRound > 1) {
  // 확인용: 그 라운드의 준비 단계까지 규칙대로 진행해 둔다.
  newGame();
  while (S.game.phase === 'prep' && S.game.round < urlRound) playRound(S.game, 'both');
  if (S.game.phase !== 'prep') S.ended = S.game.phase;
}
$('#title-row').replaceChildren(...['flame-1', 'horn-2', 'thorn-3', 'frost-4', 'storm-5'].map((id) => unitCanvas(id, 84)));
layout();
post('ready', S.game ? S.game.round : 1);

// ───── 확인과 시연에 쓰는 작은 API
window.randomUnitDefense = {
  get round() { return S.game ? S.game.round : 1; },
  get state() { return S.screen === 'title' ? 'title' : S.game.phase; },
  get seed() { return S.game ? S.game.seed : null; },
  get lives() { return S.game ? S.game.lives : LIVES; },
  get gold() { return S.game ? S.game.gold : 0; },
  get rubies() { return S.game ? S.game.rubies : 0; },
  get selected() { return S.selected; },
  get merging() { return !!S.merge; },
  get draws() { return S.game ? S.game.draws : FIRST_DRAWS; },
  get upgrades() { return S.game ? { ...S.game.upgrades } : null; },
  get best() { return S.best; },
  get units() {
    return S.game ? S.game.units.map((u) => {
      const def = core.defOf(u);
      return { uid: u.uid, id: u.id, name: def.name, grade: gradeName(def.grade), family: def.family, slot: u.slot, x: slotX(u.slot), y: slotY(u.slot) };
    }) : [];
  },
  get enemies() { return S.game ? S.game.enemies.map((e) => ({ hp: Math.round(e.hp * 10) / 10, dist: Math.round(e.dist * 100) / 100, x: e.x, y: e.y, boss: e.boss })) : []; },
  get remaining() { return S.game?.wave ? S.game.wave.toSpawn + S.game.wave.bossLeft + S.game.enemies.length : 0; },
  get boss() { const b = S.game ? roundSetup(S.game.round).boss : null; return b ? { name: b.name, hp: b.hp, lives: b.lives } : null; },
  get mergeGroups() { return S.game ? core.mergeGroups(S.game).map((g) => ({ key: g.key, label: groupLabel(g), uids: [...g.uids] })) : []; },
  get last() { return S.game?.last ? { ...S.game.last } : null; },
  get totals() { return S.game ? { ...S.game.totals } : null; },
  unitList: UNIT_LIST,
  start,
  draw: () => drawOne()?.id ?? null,
  drawAll,
  drawEpic: () => drawEpic()?.id ?? null,
  // 확인할 때만 쓴다(주소에 seed 나 round 를 주고 열었을 때). 유닛 하나를 빈 자리에 세우거나 루비를 더한다.
  give(id, rubies = 0) {
    if (!testMode || !S.game || !active()) return null;
    S.game.rubies += Math.max(0, rubies | 0);
    const def = UNITS[id];
    const slot = def ? core.bestSlot(S.game, def) : -1;
    if (slot >= 0) {
      S.game.units.push({ uid: S.game.nextUid, id, slot, cd: 0, haste: 0 });
      S.game.nextUid += 1;
      core.refreshAura(S.game);
    }
    renderAll();
    return slot >= 0 ? id : null;
  },
  // uid 하나를 주면 그 유닛의 자리에서 조합한다(재료 둘은 알아서 고른다). uid 세 개를 주면 그 셋을 재료로 첫째의 자리에서 조합한다.
  // 주지 않으면 조합할 수 있는 첫 유닛의 자리에서 조합한다.
  merge(uids) {
    if (Array.isArray(uids)) return mergeHere(uids[0], uids)?.id ?? null;
    return mergeHere(uids ?? core.mergeGroups(S.game)[0]?.uids[0])?.id ?? null;
  },
  openMerge: () => setMerge(true),
  closeMerge: () => setMerge(false),
  upgrade: doUpgrade,
  select,
  move(uid, slot) {
    const ok = core.moveUnit(S.game, uid, slot);
    save();
    renderAll();
    return ok;
  },
  startRound,
  // 시간을 dt 초만큼 직접 진행한다. 화면이 가려져 있어도, 멈춤이어도 나아간다.
  advance(dt = 1) {
    let left = Math.max(0, dt);
    while (left > 1e-9) {
      const d = Math.min(TICK, left);
      stepView(d, true);
      left -= d;
    }
    drawField();
    return S.game ? S.game.phase : 'title';
  },
  // 지금 라운드를 끝까지 계산한다.
  finishRound() {
    for (let i = 0; i < 6000 && S.game?.phase === 'wave'; i += 1) stepView(TICK * 4, true);
    drawField();
    return S.game?.last ? { ...S.game.last } : null;
  },
  // 정해진 방식대로 그 라운드의 준비 단계까지 진행한다(draw, merge, upgrade, both, full).
  auto(untilRound = TOTAL_ROUNDS, policy = 'both') {
    if (S.screen === 'title') start();
    if (!POLICIES[policy]) return null;
    if (S.game.phase === 'wave') this.finishRound();
    while (S.game.phase === 'prep' && S.game.round < untilRound) {
      playRound(S.game, policy);
      if (S.game.phase === 'prep') post('change', S.game.round);
    }
    S.selected = null;
    S.merge = null;
    S.moving = false;
    S.effects = [];
    S.fx = new Map();
    if (S.game.phase === 'prep') {
      save();
      renderAll();
    } else if (!S.ended) onTurn({ type: S.game.phase });
    return { round: S.game.round, state: S.game.phase, lives: S.game.lives };
  },
  prepare(policy = 'both') {
    if (!active() || !POLICIES[policy]) return;
    prepare(S.game, policy);
    save();
    renderAll();
  },
  speed: setSpeed,
  pause: setPaused,
  // 참을 주면 화면이 스스로 시간을 보내지 않고 advance 로만 나아간다. 정지 화면을 찍을 때 쓴다.
  hold(on = true) {
    S.held = !!on;
    kick();
  },
  openBook,
  openHelp,
  closeModal,
  reset: restart,
};
