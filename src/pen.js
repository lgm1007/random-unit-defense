// 그림을 그릴 때 쓰는 도우미. 모든 그림은 100×100 좌표 위에 코드로 그린다.
export const INK = '#15161d';
export const TAU = Math.PI * 2;

// ───── 그리기 도우미
export function P(ctx, d, fill, stroke, lw = 2.4) {
  const p = new Path2D(d);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(p);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke(p);
  }
}
export function C(ctx, x, y, r, fill, stroke, lw = 2.4) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}
export function E(ctx, x, y, rx, ry, fill, stroke, lw = 2.4, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}
export function R(ctx, x, y, w, h, r, fill, stroke, lw = 2.4) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}
// 눈 두 개. 반짝임을 하나씩 찍는다.
export function eyes(ctx, x1, x2, y, r = 2.8, color = INK) {
  for (const x of [x1, x2]) {
    C(ctx, x, y, r, color);
    C(ctx, x - r * 0.3, y - r * 0.35, r * 0.34, '#ffffff');
  }
}
// 가운데를 축으로 좌우를 뒤집어 한 번 더 그린다.
export function mirror(ctx, draw) {
  draw();
  ctx.save();
  ctx.translate(100, 0);
  ctx.scale(-1, 1);
  draw();
  ctx.restore();
}
// (cx, cy) 를 중심으로 n 번 돌려 가며 그린다.
export function spin(ctx, cx, cy, n, draw, offset = 0) {
  for (let i = 0; i < n; i += 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(offset + (i * TAU) / n);
    ctx.translate(-cx, -cy);
    draw(i);
    ctx.restore();
  }
}
export function grad(ctx, x0, y0, x1, y1, ...stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}
export function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
