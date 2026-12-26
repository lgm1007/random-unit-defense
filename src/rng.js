// 씨앗으로 재현되는 난수(mulberry32). 상태가 숫자 하나라서 게임 상태에 그대로 넣어 둘 수 있다.
// next(box, key) 는 box[key] 에 든 상태를 한 번 나아가게 하고 0 이상 1 미만의 수를 돌려준다.
export function next(box, key) {
  const a = (box[key] + 0x6d2b79f5) >>> 0;
  box[key] = a;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// 정수 여러 개를 섞어 씨앗 하나로 만든다.
export function mixSeed(...parts) {
  let h = 0x811c9dc5;
  for (const p of parts) {
    let x = Math.imul((p | 0) ^ 0x9e3779b9, 0x85ebca6b);
    x ^= x >>> 13;
    x = Math.imul(x, 0xc2b2ae35);
    x ^= x >>> 16;
    h = Math.imul(h ^ x, 0x01000193);
    h ^= h >>> 15;
  }
  return h >>> 0;
}

// 문자열 씨앗(?seed=abc)을 정수로 바꾼다. 숫자만 있으면 그 숫자를 쓴다.
export function parseSeed(text) {
  if (text == null || text === '') return null;
  if (/^\d+$/.test(text)) return Number(text) >>> 0;
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

export function newSeed() {
  return (Math.floor(Math.random() * 0xffffffff) ^ Date.now()) >>> 0;
}
