// マンガ風の絵。すべて ctx の現在の座標系に描く。
const TAU = Math.PI * 2;
export const INK = '#1b1410';
const LINE = 6.5;
const POOP_COLORS = { 1: '#c9722b', 2: '#b85c1e', 3: '#9c4715' };
const POOP_SHINE = '#f2a65a';
const RED = '#ff3b30';
const BLUE = '#19b5fe';
const FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
}

function fillStroke(ctx) {
  ctx.fill();
  ctx.stroke();
}

function starPath(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const q = i % 2 ? r * 0.48 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  ctx.closePath();
}

// 体の各段（半径1のとき）: x, y, 横半径, 縦半径
const TIERS = [[0, 0.5, 1, 0.42], [0, 0.06, 0.76, 0.38], [0.02, -0.36, 0.5, 0.32]];

function bodyPaths(ctx, paint) {
  for (const tier of TIERS) {
    ellipse(ctx, ...tier);
    paint();
  }
  ctx.beginPath();
  ctx.moveTo(-0.34, -0.5);
  ctx.quadraticCurveTo(-0.08, -0.72, 0.02, -1.08);
  ctx.quadraticCurveTo(0.5, -0.82, 0.42, -0.4);
  ctx.closePath();
  paint();
}

// 進みながらぷるぷる揺れる変形
export function wobble(ctx, time) {
  const w = Math.sin(time * 7) * 0.05;
  ctx.rotate(w);
  ctx.scale(1 + w * 0.8, 1 - w * 0.8);
}

// 原点を中心に、半径 r のうんちを描く
export function drawPoop(ctx, r, hp, flash) {
  ctx.save();
  ctx.scale(r, r);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 先に全部の輪郭、次に全部の中身を塗り、段の境目の線を消す
  ctx.strokeStyle = INK;
  ctx.lineWidth = (LINE * 2) / r;
  bodyPaths(ctx, () => ctx.stroke());
  ctx.fillStyle = flash ? '#fff' : POOP_COLORS[hp];
  bodyPaths(ctx, () => ctx.fill());

  ctx.strokeStyle = POOP_SHINE;
  ctx.lineWidth = 0.09;
  for (const [cy, rx, ry] of [[0.5, 0.84, 0.27], [0.06, 0.6, 0.24]]) {
    ctx.beginPath();
    ctx.ellipse(0, cy, rx, ry, 0, Math.PI * 0.98, Math.PI * 1.2);
    ctx.stroke();
  }
  drawFace(ctx);
  ctx.restore();
}

function drawFace(ctx) {
  ctx.strokeStyle = INK;
  for (const side of [-1, 1]) {
    const big = side > 0 ? 0.06 : 0;
    ctx.fillStyle = '#fff';
    ctx.lineWidth = 0.09;
    ellipse(ctx, side * 0.3, 0.1, 0.21 + big, 0.23 + big);
    fillStroke(ctx);
    ctx.fillStyle = INK;
    ellipse(ctx, side * 0.23, 0.15, 0.09, 0.11);
    ctx.fill();
    ctx.lineWidth = 0.12;
    ctx.beginPath();
    ctx.moveTo(side * 0.56, -0.3);
    ctx.lineTo(side * 0.14, -0.14);
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0.42, 0.3, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff6b81';
  ctx.lineWidth = 0.05;
  ellipse(ctx, 0.08, 0.66, 0.15, 0.2);
  fillStroke(ctx);
}

export function drawTurret(ctx, angle, kick) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = LINE;
  ctx.save();
  ctx.rotate(angle);
  ctx.fillStyle = BLUE;
  ctx.beginPath();
  ctx.roundRect(5 - kick, -18, 50, 36, 5);
  fillStroke(ctx);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(47 - kick, -24, 16, 48, 5);
  fillStroke(ctx);
  ctx.restore();
  ctx.fillStyle = RED;
  ellipse(ctx, 0, 0, 36, 36);
  fillStroke(ctx);
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 4;
  starPath(ctx, 20);
  fillStroke(ctx);
  ctx.restore();
}

// スッポン。(x, y) が吸盤の中心
export function drawPlunger(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.fillStyle = '#e8b06a';
  ctx.beginPath();
  ctx.roundRect(-42, -4.5, 36, 9, 3);
  fillStroke(ctx);
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(-9, -7);
  ctx.quadraticCurveTo(-1, -16, 11, -16);
  ctx.lineTo(11, 16);
  ctx.quadraticCurveTo(-1, 16, -9, 7);
  ctx.closePath();
  fillStroke(ctx);
  ctx.restore();
}

export function drawRays(ctx, reach, turn) {
  ctx.fillStyle = '#ffd400';
  ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
  ctx.fillStyle = '#ffb800';
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16 + turn;
    const b = a + TAU / 32;
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * reach * 1.1, Math.sin(a) * reach * 1.1);
    ctx.lineTo(Math.cos(b) * reach * 1.1, Math.sin(b) * reach * 1.1);
  }
  ctx.fill();
}

// 端へ行くほど大きくなる網点
export function drawDots(ctx, w, h) {
  const gap = 18;
  const reach = Math.hypot(w, h) / 2;
  ctx.fillStyle = 'rgba(255, 90, 40, 0.35)';
  ctx.beginPath();
  for (let row = 0; row * gap <= h; row++) {
    for (let x = (row % 2) * (gap / 2); x <= w; x += gap) {
      const px = x - w / 2;
      const py = row * gap - h / 2;
      const r = (Math.hypot(px, py) / reach - 0.45) * 11;
      if (r < 0.4) continue;
      ctx.moveTo(px + r, py);
      ctx.arc(px, py, r, 0, TAU);
    }
  }
  ctx.fill();
}

export function setWordFont(ctx, size) {
  ctx.font = `900 ${size}px ${FONT}`;
}

// 墨と白の二重縁の擬音。フォントは setWordFont で先に決めておく
export function drawWord(ctx, text) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 15;
  ctx.strokeText(text, 0, 0);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 7;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = RED;
  ctx.fillText(text, 0, 0);
}
