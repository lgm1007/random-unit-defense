// 전장을 캔버스에 그린다. 바닥과 길은 한 번만 그려 두고, 유닛과 적과 효과는 그때그때 그 위에 그린다.
import { COLS, ROWS, PATH_POINTS, LANDS } from './config.js';
import { SLOTS, SEGMENTS, PATH_LENGTH, pathAt, slotX, slotY, slotLand, bySlotOrder } from './path.js';
import { UNITS, GRADES } from './units.js';
import { unitImage, enemyImage } from './sprites.js';

const TAU = Math.PI * 2;
const FOOT = 0.27; // 칸 가운데에서 유닛의 발밑까지(칸)
const UNIT_SIZE = 1.28; // 유닛 그림의 한 변(칸). 머리가 위 칸으로 조금 올라간다

// 갈래별 공격 효과
const SHOTS = {
  flame: { color: '#ffb347', glow: '#ff7a1f', width: 0.09, dur: 0.26, ring: '255,150,60' },
  frost: { color: '#c8f0ff', glow: '#58b8ee', width: 0.08, dur: 0.26, ring: '130,210,255' },
  storm: { color: '#fff7b0', glow: '#ffd93b', width: 0.06, dur: 0.22, bolt: true },
  claw: { color: '#ffffff', glow: '#ffb09a', dur: 0.22, slash: true },
  venom: { color: '#b4ef5a', glow: '#5fae2a', width: 0.08, dur: 0.26, splat: true },
  horn: { color: '#fff0d0', glow: '#d8a45a', dur: 0.24, bump: true },
  cannon: { color: '#fff8dc', glow: '#ffb52e', width: 0.13, dur: 0.26, burst: true },
  rapid: { color: '#ffe86a', glow: '#ff9a2e', width: 0.045, dur: 0.11 },
  tempo: { color: '#ffe08a', glow: '#d39a22', width: 0.05, dur: 0.22 },
};

// 0~1 사이의 고정된 난수. 바닥 무늬가 매번 같게 나온다.
function noise(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function createField(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0;
  let H = 0;
  let cell = 0;
  let ratio = 1;
  let ground = null;

  let ox = 0; // 칸 (0, 0) 의 왼쪽 위가 캔버스에서 놓이는 곳
  let oy = 0;

  const px = (v) => (v + 0.5) * cell;

  function pathLine(g) {
    g.beginPath();
    PATH_POINTS.forEach(([x, y], i) => {
      // 들어오는 쪽과 나가는 쪽은 캔버스 끝까지 잇는다.
      let tx = px(x);
      let ty = px(y);
      if (i === 0) tx = Math.min(tx, -ox - cell);
      if (i === PATH_POINTS.length - 1) ty = Math.min(ty, -oy - cell);
      if (i) g.lineTo(tx, ty);
      else g.moveTo(tx, ty);
    });
  }

  // 땅의 네모. 맵 가장자리에 닿은 변은 캔버스 밖까지 늘린다.
  function landRect(land) {
    const gap = cell * 0.07;
    const far = Math.max(W, H) + cell;
    let x0 = (land.x) * cell + gap;
    let y0 = (land.y) * cell + gap;
    let x1 = (land.x + land.w) * cell - gap;
    let y1 = (land.y + land.h) * cell - gap;
    if (land.x <= 0) x0 = -far;
    if (land.y <= 0) y0 = -far;
    if (land.x + land.w >= COLS) x1 = far;
    if (land.y + land.h >= ROWS) y1 = far;
    return [x0, y0, x1 - x0, y1 - y0];
  }

  function paintGround() {
    ground = document.createElement('canvas');
    ground.width = canvas.width;
    ground.height = canvas.height;
    const g = ground.getContext('2d');
    g.scale(ratio, ratio);
    g.translate(ox, oy);
    const c = cell;
    const left = -ox;
    const top = -oy;
    // 바닥은 모두 흙길이다. 적이 지나지 않는 길은 이 색 그대로 남는다.
    const dirt = g.createLinearGradient(0, top, 0, top + H);
    dirt.addColorStop(0, '#a08d68');
    dirt.addColorStop(1, '#94815e');
    g.fillStyle = dirt;
    g.fillRect(left, top, W, H);
    for (let i = 0; i < 220; i += 1) {
      g.fillStyle = i % 2 ? 'rgba(70,56,36,0.16)' : 'rgba(255,240,200,0.1)';
      g.beginPath();
      g.ellipse(left + noise(i + 5000) * W, top + noise(i + 5300) * H, c * (0.03 + noise(i + 5600) * 0.06), c * 0.03, 0, 0, TAU);
      g.fill();
    }
    // 적이 지나는 길
    g.lineJoin = 'round';
    g.lineCap = 'butt';
    for (const [color, width] of [['rgba(50,38,22,0.4)', 0.98], ['#8a7350', 0.9], ['#dcc79a', 0.78], ['#e9d8ae', 0.54]]) {
      pathLine(g);
      g.strokeStyle = color;
      g.lineWidth = c * width;
      g.stroke();
    }
    // 자갈
    for (let i = 0; i < 110; i += 1) {
      const p = pathAt(noise(i + 2000) * PATH_LENGTH);
      const o = (noise(i + 2300) - 0.5) * 0.6;
      g.fillStyle = i % 2 ? 'rgba(120,96,62,0.28)' : 'rgba(255,255,255,0.22)';
      g.beginPath();
      g.ellipse(px(p.x + (p.dx ? 0 : o)), px(p.y + (p.dy ? 0 : o)), c * (0.02 + noise(i + 2900) * 0.03), c * 0.022, 0, 0, TAU);
      g.fill();
    }
    // 가는 방향
    g.fillStyle = 'rgba(120,96,62,0.5)';
    for (const s of SEGMENTS) {
      for (let t = s.len % 2 ? 1.5 : 1; t < s.len - 0.4; t += 1.5) {
        const x = px(s.x0 + s.dx * t);
        const y = px(s.y0 + s.dy * t);
        if (x < left + c * 0.4 || y < top + c * 0.6) continue;
        g.save();
        g.translate(x, y);
        g.rotate(Math.atan2(s.dy, s.dx));
        g.beginPath();
        g.moveTo(c * 0.13, 0);
        g.lineTo(-c * 0.07, -c * 0.12);
        g.lineTo(-c * 0.01, 0);
        g.lineTo(-c * 0.07, c * 0.12);
        g.closePath();
        g.fill();
        g.restore();
      }
    }
    // 땅: 길보다 조금 높은 풀밭
    LANDS.forEach((land, li) => {
      const [x, y, w, h] = landRect(land);
      const r = c * 0.16;
      g.beginPath();
      g.roundRect(x, y + c * 0.07, w, h, r);
      g.fillStyle = 'rgba(40,30,18,0.45)';
      g.fill();
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fillStyle = '#2b5540';
      g.fill();
      g.save();
      g.beginPath();
      g.roundRect(x + c * 0.045, y + c * 0.04, w - c * 0.09, h - c * 0.1, r * 0.8);
      g.clip();
      const grass = g.createLinearGradient(0, top, 0, top + H);
      grass.addColorStop(0, '#43795a');
      grass.addColorStop(1, '#386a4f');
      g.fillStyle = grass;
      g.fillRect(left, top, W, H);
      const bx = Math.max(x, left);
      const by = Math.max(y, top);
      const bw = Math.min(x + w, left + W) - bx;
      const bh = Math.min(y + h, top + H) - by;
      const area = (bw * bh) / (c * c);
      for (let i = 0; i < area * 1.1; i += 1) {
        const k = li * 977 + i;
        g.fillStyle = i % 3 ? 'rgba(255,255,255,0.03)' : 'rgba(10,30,20,0.07)';
        g.beginPath();
        g.ellipse(bx + noise(k) * bw, by + noise(k + 200) * bh, (0.4 + noise(k + 400) * 0.8) * c, (0.25 + noise(k + 600) * 0.4) * c, noise(k + 800) * 3, 0, TAU);
        g.fill();
      }
      for (let i = 0; i < area * 3.2; i += 1) {
        const k = li * 977 + i;
        const tx = bx + noise(k + 1000) * bw;
        const ty = by + noise(k + 1300) * bh;
        g.strokeStyle = i % 2 ? 'rgba(160,220,150,0.22)' : 'rgba(20,50,35,0.25)';
        g.lineWidth = Math.max(1, c * 0.02);
        g.beginPath();
        g.moveTo(tx, ty);
        g.lineTo(tx + c * 0.03, ty - c * 0.08);
        g.stroke();
      }
      // 자리가 없는 바깥쪽에는 덤불을 둔다
      for (let i = 0; i < 26; i += 1) {
        const k = li * 613 + i;
        const tx = bx + noise(k + 3000) * bw;
        const ty = by + noise(k + 3300) * bh;
        if (tx > -c * 0.75 && tx < (COLS + 0.75) * c && ty > -c * 0.6 && ty < (ROWS + 0.75) * c) continue;
        const s = c * (0.16 + noise(k + 3600) * 0.14);
        g.fillStyle = '#2a5a41';
        g.beginPath();
        g.arc(tx - s * 0.6, ty, s * 0.8, 0, TAU);
        g.arc(tx + s * 0.6, ty, s * 0.8, 0, TAU);
        g.arc(tx, ty - s * 0.5, s, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(150,210,140,0.35)';
        g.beginPath();
        g.arc(tx - s * 0.2, ty - s * 0.75, s * 0.42, 0, TAU);
        g.fill();
      }
      g.restore();
    });
    // 자리: 유닛이 설 곳을 옅은 타원으로 표시한다
    for (const s of SLOTS) {
      g.beginPath();
      g.ellipse(px(slotX(s)), px(slotY(s)) + c * FOOT, c * 0.36, c * 0.125, 0, 0, TAU);
      g.fillStyle = 'rgba(12,36,26,0.22)';
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.15)';
      g.lineWidth = Math.max(1, c * 0.018);
      g.stroke();
    }
    // 들어오는 굴(왼쪽 끝)
    const gy = px(PATH_POINTS[0][1]);
    const hole = g.createRadialGradient(left, gy, c * 0.05, left, gy, c * 0.62);
    hole.addColorStop(0, '#120c1c');
    hole.addColorStop(0.7, '#2a1c3f');
    hole.addColorStop(1, 'rgba(60,40,90,0)');
    g.fillStyle = hole;
    g.beginPath();
    g.ellipse(left, gy, c * 0.42, c * 0.56, 0, 0, TAU);
    g.fill();
    g.strokeStyle = '#6b5a86';
    g.lineWidth = c * 0.07;
    g.beginPath();
    g.ellipse(left, gy, c * 0.34, c * 0.47, 0, -Math.PI / 2, Math.PI / 2);
    g.stroke();
    // 나가는 문(위쪽 끝)
    const gx = px(PATH_POINTS[PATH_POINTS.length - 1][0]);
    g.save();
    g.translate(0, top);
    g.fillStyle = '#3a2a1c';
    g.fillRect(gx - c * 0.37, 0, c * 0.74, c * 0.2);
    for (const side of [-1, 1]) {
      const tx = gx + side * c * 0.5;
      g.fillStyle = '#b9b3a6';
      g.strokeStyle = '#3c3a36';
      g.lineWidth = Math.max(1, c * 0.03);
      g.beginPath();
      g.rect(tx - c * 0.14, -c * 0.02, c * 0.28, c * 0.5);
      g.fill();
      g.stroke();
      g.fillStyle = '#8f897c';
      g.fillRect(tx - c * 0.14, c * 0.3, c * 0.28, c * 0.05);
      g.fillStyle = '#d6d0c2';
      g.beginPath();
      g.rect(tx - c * 0.17, c * 0.44, c * 0.34, c * 0.09);
      g.fill();
      g.stroke();
    }
    g.fillStyle = '#ffd45a';
    g.strokeStyle = '#3c3a36';
    g.beginPath();
    g.moveTo(gx - c * 0.37, c * 0.2);
    g.lineTo(gx + c * 0.37, c * 0.2);
    g.lineTo(gx + c * 0.3, c * 0.28);
    g.lineTo(gx - c * 0.3, c * 0.28);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }

  function resize(cssW, cssH) {
    ratio = Math.min(3, window.devicePixelRatio || 1);
    W = cssW;
    H = cssH;
    cell = Math.min(W / COLS, H / ROWS);
    ox = (W - cell * COLS) / 2;
    oy = (H - cell * ROWS) / 2;
    canvas.width = Math.max(1, Math.round(W * ratio));
    canvas.height = Math.max(1, Math.round(H * ratio));
    paintGround();
  }

  function ring(x, y, r, color, width, dash) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash ?? []);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 유닛의 발밑 타원
  function foot(slot, k = 1) {
    ctx.beginPath();
    ctx.ellipse(px(slotX(slot)), px(slotY(slot)) + cell * FOOT, cell * 0.45 * k, cell * 0.155 * k, 0, 0, TAU);
  }

  function drawUnits(scene) {
    const { game, clock, reduced } = scene;
    const c = cell;
    const picks = scene.merge ? scene.merge.picks : null;
    const candidates = scene.merge ? scene.merge.candidates : null;
    // 아래 줄의 유닛이 위 줄을 가리도록 위에서부터 그린다.
    const order = [...game.units].sort((a, b) => bySlotOrder(a.slot, b.slot));
    for (const u of order) {
      const x = px(slotX(u.slot));
      const fy = px(slotY(u.slot)) + c * FOOT; // 발밑
      const fx = scene.fx?.get(u.uid);
      let scale = 1;
      let dx = 0;
      let dy = 0;
      if (fx && !reduced) {
        const age = clock - fx.born;
        if (age < 0.32) {
          const p = age / 0.32;
          scale *= 0.5 + 0.5 * (1 + 0.35 * Math.sin(p * Math.PI)) * Math.min(1, p * 1.6);
        }
        const kick = clock - fx.kick;
        if (kick >= 0 && kick < 0.14) {
          const k = 1 - kick / 0.14;
          dx = fx.kx * k * c * 0.07;
          dy = fx.ky * k * c * 0.07 - c * 0.03 * k;
        }
      }
      const dim = candidates && !candidates.has(u.uid) && scene.merge.fresh !== u.uid;
      const picked = picks && picks.includes(u.uid);
      if (candidates && candidates.has(u.uid) && !picked) {
        foot(u.slot, 1.12);
        ctx.strokeStyle = `rgba(255,255,255,${reduced ? 0.8 : 0.5 + 0.35 * Math.sin(clock * 5)})`;
        ctx.lineWidth = Math.max(1.5, c * 0.04);
        ctx.stroke();
      }
      if (picked) {
        foot(u.slot, 1.16);
        ctx.fillStyle = 'rgba(255,214,90,0.4)';
        ctx.fill();
        ctx.strokeStyle = '#ffd45a';
        ctx.lineWidth = Math.max(2, c * 0.05);
        ctx.stroke();
      }
      if (scene.kind === u.id && scene.selected !== u.uid && !scene.merge) {
        // 고른 유닛과 똑같은 유닛
        foot(u.slot, 1.12);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = Math.max(1.5, c * 0.03);
        ctx.setLineDash([c * 0.08, c * 0.06]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (scene.selected === u.uid && !scene.merge) {
        foot(u.slot, 1.16);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(2, c * 0.045);
        ctx.stroke();
      }
      // 그림의 발밑 고리 가운데(50%, 84%)가 칸의 발밑에 오게 놓는다.
      const size = c * UNIT_SIZE * scale;
      const img = unitImage(u.id, c * UNIT_SIZE * ratio);
      ctx.globalAlpha = dim ? 0.4 : 1;
      ctx.drawImage(img, x + dx - size / 2, fy + dy - size * 0.84, size, size);
      ctx.globalAlpha = 1;
      if (u.haste > 0 && !dim) {
        // 박자의 도움을 받는 유닛에 작은 표시
        const bx = x + c * 0.33;
        const by = fy - c * 0.02;
        ctx.fillStyle = '#1b1f2b';
        ctx.beginPath();
        ctx.arc(bx, by, c * 0.11, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#ffd45a';
        ctx.lineWidth = Math.max(1, c * 0.028);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const o of [-0.032, 0.032]) {
          ctx.moveTo(bx + (o - 0.028) * c, by - c * 0.045);
          ctx.lineTo(bx + (o + 0.028) * c, by);
          ctx.lineTo(bx + (o - 0.028) * c, by + c * 0.045);
        }
        ctx.stroke();
      }
      const same = scene.counts?.get(u.id) ?? 0;
      if (same >= 2 && !picked && !dim) {
        // 똑같은 유닛이 몇 마리인지. 조합할 수 있으면 금색이다.
        const ready = scene.ready?.has(u.id);
        const bx = x - c * 0.35;
        const by = fy - c * 0.02;
        ctx.fillStyle = ready ? '#ffd45a' : '#1b1f2b';
        ctx.beginPath();
        ctx.arc(bx, by, c * 0.115, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = ready ? '#1b1f2b' : 'rgba(255,255,255,0.55)';
        ctx.lineWidth = Math.max(1, c * 0.02);
        ctx.stroke();
        ctx.fillStyle = ready ? '#1b1f2b' : '#ffffff';
        ctx.font = `800 ${c * 0.17}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(same), bx, by + c * 0.01);
      }
      if (picked) {
        const n = picks.indexOf(u.uid) + 1;
        const bx = x - c * 0.34;
        const by = fy - c * 0.02;
        ctx.fillStyle = '#ffd45a';
        ctx.beginPath();
        ctx.arc(bx, by, c * 0.13, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#1b1f2b';
        ctx.lineWidth = Math.max(1, c * 0.025);
        ctx.stroke();
        ctx.fillStyle = '#1b1f2b';
        ctx.font = `800 ${c * 0.19}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(n), bx, by + c * 0.01);
      }
    }
  }

  function drawRange(scene) {
    const u = scene.game.units.find((v) => v.uid === scene.selected);
    if (!u || scene.merge) return;
    const def = UNITS[u.id];
    const x = px(slotX(u.slot));
    const y = px(slotY(u.slot));
    ctx.beginPath();
    ctx.arc(x, y, def.range * cell, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ring(x, y, def.range * cell, 'rgba(255,255,255,0.6)', Math.max(1, cell * 0.025), [cell * 0.12, cell * 0.1]);
    if (def.trait.kind === 'aura') {
      // 박자가 닿는 땅
      const [lx, ly, lw, lh] = landRect(slotLand(u.slot));
      ctx.beginPath();
      ctx.roundRect(lx, ly, lw, lh, cell * 0.16);
      ctx.strokeStyle = 'rgba(255,214,90,0.85)';
      ctx.lineWidth = Math.max(1.5, cell * 0.04);
      ctx.stroke();
    }
  }

  function drawEnemies(scene) {
    const { game, clock, reduced } = scene;
    const c = cell;
    const list = [...game.enemies].sort((a, b) => a.y - b.y || a.dist - b.dist);
    for (const e of list) {
      if (e.dist < 0.15) continue;
      const size = c * 0.7;
      const bob = reduced || e.stunT > 0 ? 0 : Math.abs(Math.sin(clock * 7 + e.eid * 1.7)) * c * 0.035;
      const x = px(e.x);
      const y = px(e.y) - bob;
      const fade = Math.min(1, (e.dist - 0.15) / 0.5, (PATH_LENGTH - e.dist) / 0.5 + 0.2);
      ctx.globalAlpha = Math.max(0, fade);
      if (e.slowT > 0) {
        ctx.beginPath();
        ctx.ellipse(x, px(e.y) + size * 0.4, size * 0.5, size * 0.17, 0, 0, TAU);
        ctx.fillStyle = 'rgba(150,220,255,0.6)';
        ctx.fill();
      }
      const img = enemyImage(e.look, size * ratio);
      ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
      if (e.poisonT > 0) {
        ctx.fillStyle = 'rgba(160,240,80,0.9)';
        for (let i = 0; i < 3; i += 1) {
          const p = reduced ? i / 3 : (clock * 1.3 + i / 3 + e.eid * 0.37) % 1;
          ctx.beginPath();
          ctx.arc(x + (i - 1) * size * 0.26, y + size * 0.1 - p * size * 0.5, size * 0.065 * (1 - p * 0.5), 0, TAU);
          ctx.fill();
        }
      }
      if (e.stunT > 0) {
        ctx.fillStyle = '#ffe24d';
        for (let i = 0; i < 3; i += 1) {
          const a = (reduced ? 0 : clock * 6) + (i * TAU) / 3;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * size * 0.34, y - size * 0.5 + Math.sin(a) * size * 0.1, size * 0.07, 0, TAU);
          ctx.fill();
        }
      }
      // 체력 막대
      const bw = size * 0.8;
      const bh = Math.max(2, c * 0.065);
      const by = y - size * 0.64;
      ctx.fillStyle = 'rgba(15,18,26,0.78)';
      ctx.fillRect(x - bw / 2 - 1, by - 1, bw + 2, bh + 2);
      const hp = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = e.poisonT > 0 ? '#9be04a' : hp > 0.5 ? '#ff6f6f' : '#ffb04a';
      ctx.fillRect(x - bw / 2, by, bw * hp, bh);
      ctx.globalAlpha = 1;
    }
  }

  function drawEffects(scene) {
    const { clock, reduced } = scene;
    const c = cell;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const f of scene.effects) {
      const p = (clock - f.t0) / f.dur;
      if (p < 0 || p >= 1) continue;
      const a = 1 - p;
      if (f.type === 'shot') {
        const look = SHOTS[f.line];
        const x0 = px(f.x0);
        const y0 = px(f.y0);
        const x1 = px(f.x1);
        const y1 = px(f.y1);
        if (look.slash || look.bump) {
          const n = look.slash ? 3 : 1;
          const big = f.crit ? 1.5 : 1;
          ctx.strokeStyle = f.crit ? '#ffe24d' : look.color;
          ctx.globalAlpha = a;
          ctx.lineWidth = c * (look.slash ? 0.05 : 0.07) * big;
          for (let i = 0; i < n; i += 1) {
            const o = (i - (n - 1) / 2) * c * 0.13 * big;
            const len = c * 0.2 * big * (reduced ? 1 : 0.5 + p * 0.5);
            ctx.beginPath();
            if (look.slash) {
              ctx.moveTo(x1 + o - len, y1 - len);
              ctx.lineTo(x1 + o + len * 0.6, y1 + len);
            } else {
              ctx.arc(x1, y1, c * (0.16 + p * 0.22), 0, TAU);
            }
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        } else if (look.bolt) {
          ctx.globalAlpha = a;
          for (const [color, w] of [[look.glow, 0.11], [look.color, look.width]]) {
            ctx.strokeStyle = color;
            ctx.lineWidth = c * w;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            let fromX = x0;
            let fromY = y0;
            (f.points ?? [[f.x1, f.y1]]).forEach(([tx, ty], k) => {
              const ex = px(tx);
              const ey = px(ty);
              for (let j = 1; j <= 3; j += 1) {
                const t = j / 3;
                const jag = j < 3 ? (noise(f.seed + k * 7 + j) - 0.5) * c * 0.28 : 0;
                ctx.lineTo(fromX + (ex - fromX) * t + jag, fromY + (ey - fromY) * t - jag);
              }
              fromX = ex;
              fromY = ey;
            });
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        } else {
          // 날아가는 탄
          const head = reduced ? 1 : Math.min(1, p / 0.55);
          const tail = reduced ? 0 : Math.max(0, head - 0.45);
          if (p < 0.55 || reduced) {
            ctx.globalAlpha = reduced ? a * 0.7 : 1;
            for (const [color, w] of [[look.glow, look.width * 1.9], [look.color, look.width]]) {
              ctx.strokeStyle = color;
              ctx.lineWidth = c * w;
              ctx.beginPath();
              ctx.moveTo(x0 + (x1 - x0) * tail, y0 + (y1 - y0) * tail);
              ctx.lineTo(x0 + (x1 - x0) * head, y0 + (y1 - y0) * head);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          }
          if (p >= 0.5 || reduced) {
            const q = reduced ? 0.6 : (p - 0.5) / 0.5;
            if (f.radius && look.ring) {
              ctx.beginPath();
              ctx.arc(x1, y1, f.radius * c * (0.35 + 0.65 * q), 0, TAU);
              ctx.fillStyle = `rgba(${look.ring},${0.28 * (1 - q)})`;
              ctx.fill();
              ring(x1, y1, f.radius * c * (0.35 + 0.65 * q), `rgba(${look.ring},${0.9 * (1 - q)})`, c * 0.04);
            } else if (look.burst || look.splat) {
              ctx.fillStyle = look.color;
              ctx.globalAlpha = 1 - q;
              for (let i = 0; i < 6; i += 1) {
                const ang = (i / 6) * TAU + f.seed;
                ctx.beginPath();
                ctx.arc(x1 + Math.cos(ang) * c * 0.22 * q, y1 + Math.sin(ang) * c * 0.22 * q, c * (look.burst ? 0.06 : 0.05) * (1 - q * 0.5), 0, TAU);
                ctx.fill();
              }
              ctx.globalAlpha = 1;
            }
          }
        }
      } else if (f.type === 'pop') {
        const x = px(f.x);
        const y = px(f.y);
        ctx.globalAlpha = a;
        ring(x, y, c * (0.3 + p * 0.65), f.color, c * 0.07 * a + 1);
        for (let i = 0; i < 8; i += 1) {
          const ang = (i / 8) * TAU;
          ctx.fillStyle = f.color;
          ctx.beginPath();
          ctx.arc(x + Math.cos(ang) * c * (0.4 + p * 0.5), y + Math.sin(ang) * c * (0.4 + p * 0.5), c * 0.045 * a, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (f.type === 'puff') {
        const x = px(f.x);
        const y = px(f.y);
        ctx.fillStyle = f.color;
        ctx.globalAlpha = a * 0.8;
        for (let i = 0; i < 5; i += 1) {
          const ang = (i / 5) * TAU + f.seed;
          ctx.beginPath();
          ctx.arc(x + Math.cos(ang) * c * 0.3 * p * f.size, y + Math.sin(ang) * c * 0.3 * p * f.size, c * 0.11 * a * f.size, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (f.type === 'text') {
        ctx.globalAlpha = Math.min(1, a * 1.6);
        ctx.font = `800 ${c * f.size}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = c * 0.06;
        ctx.strokeStyle = 'rgba(15,18,26,0.9)';
        ctx.strokeText(f.text, px(f.x), px(f.y) - c * (0.45 + p * 0.35));
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, px(f.x), px(f.y) - c * (0.45 + p * 0.35));
        ctx.globalAlpha = 1;
      } else if (f.type === 'leak') {
        const [gx] = PATH_POINTS[PATH_POINTS.length - 1];
        const g = ctx.createRadialGradient(px(gx), -oy, 0, px(gx), -oy, c * 2.2);
        g.addColorStop(0, `rgba(255,70,70,${0.75 * a})`);
        g.addColorStop(1, 'rgba(255,70,70,0)');
        ctx.fillStyle = g;
        ctx.fillRect(px(gx) - c * 2.2, -oy, c * 4.4, c * 2.2);
      }
    }
  }

  // scene: { game, clock, selected, kind, counts, ready, moving, merge: { candidates, picks, fresh }, effects, fx, reduced }
  function draw(scene) {
    if (!ground) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(ground, 0, 0);
    ctx.setTransform(ratio, 0, 0, ratio, ox * ratio, oy * ratio);
    if (scene.moving || (scene.selected != null && !scene.merge)) {
      // 옮길 수 있는 빈 자리를 옅게 보여 준다
      const used = new Set(scene.game.units.map((u) => u.slot));
      ctx.fillStyle = scene.moving ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)';
      for (const s of SLOTS) {
        if (used.has(s)) continue;
        foot(s, 0.78);
        ctx.fill();
      }
    }
    drawRange(scene);
    drawUnits(scene);
    drawEnemies(scene);
    drawEffects(scene);
  }

  return { resize, draw, get cell() { return cell; }, get width() { return W; }, get height() { return H; }, get ox() { return ox; }, get oy() { return oy; } };
}

export const shotDuration = (line) => SHOTS[line]?.dur ?? 0.2;
export const gradeColor = (g) => GRADES[g].color;
