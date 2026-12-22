// 背景の一覧。原点は画面中央、w・h は論理サイズ。先頭が初期の背景。
//   under(ctx, w, h, time)  毎回描く、いちばん奥の動く部分（省略可）
//   still(ctx, w, h)        動かない部分。描画側が一度だけ描いて使い回す
//   over(ctx, w, h, time)   毎回描く、手前の動く部分（省略可）
import { INK, TAU, ellipse, fillStroke, starPath } from './sprites.js';

// i ごとに決まる 0〜1 の値。星や草をいつも同じ場所に散らすために使う
const scatter = i => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
const place = (i, w, h) => [(scatter(i) - 0.5) * w, (scatter(i + 99) - 0.5) * h];

// 端へ行くほど大きくなる網点
function halftone(ctx, w, h, color, from, growth) {
  const gap = 18;
  const reach = Math.hypot(w, h) / 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let row = 0; row * gap <= h; row++) {
    for (let col = (row % 2) * (gap / 2); col <= w; col += gap) {
      const x = col - w / 2;
      const y = row * gap - h / 2;
      const r = (Math.hypot(x, y) / reach - from) * growth;
      if (r < 0.4) continue;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
  }
  ctx.fill();
}

const comic = {
  name: '集中線',
  under(ctx, w, h, time) {
    const reach = Math.hypot(w, h) / 2 + 20;
    ctx.fillStyle = '#ffd400';
    ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
    ctx.fillStyle = '#ffb800';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * TAU) / 16 + time * 0.12;
      const b = a + TAU / 32;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * reach * 1.1, Math.sin(a) * reach * 1.1);
      ctx.lineTo(Math.cos(b) * reach * 1.1, Math.sin(b) * reach * 1.1);
    }
    ctx.fill();
  },
  still(ctx, w, h) {
    halftone(ctx, w, h, 'rgba(255, 90, 40, 0.35)', 0.45, 11);
  },
};

const space = {
  name: '宇宙',
  still(ctx, w, h) {
    const sky = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    sky.addColorStop(0, '#3a2a86');
    sky.addColorStop(1, '#8b56c9');
    ctx.fillStyle = sky;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    halftone(ctx, w, h, 'rgba(255, 255, 255, 0.07)', 0.3, 9);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let i = 0; i < 50; i++) {
      ellipse(ctx, ...place(i, w, h), 1.8, 1.8);
      ctx.fill();
    }
    ringedPlanet(ctx, -w / 2 + 74, h / 2 - 90);
    greenPlanet(ctx, w / 2 - 64, -h / 2 + 124);
  },
  over(ctx, w, h, time) {
    ctx.save();
    ctx.fillStyle = '#fff3a8';
    for (let i = 0; i < 12; i++) {
      const [x, y] = place(i + 600, w, h);
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.3 + i));
      ctx.translate(x, y);
      starPath(ctx, 7);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },
};

function ringedPlanet(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.35);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.fillStyle = '#ffb347';
  ellipse(ctx, 0, 0, 36, 36);
  fillStroke(ctx);
  ctx.fillStyle = '#e8892b';
  ellipse(ctx, -10, -9, 9, 6);
  ctx.fill();
  ellipse(ctx, 12, 10, 7, 5);
  ctx.fill();
  for (const [color, width] of [[INK, 15], ['#ffe58a', 7]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 4, 60, 15, 0, -0.35, Math.PI + 0.35);
    ctx.stroke();
  }
  ctx.restore();
}

function greenPlanet(ctx, x, y) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.fillStyle = '#7fe3d0';
  ellipse(ctx, x, y, 25, 25);
  fillStroke(ctx);
  ctx.fillStyle = '#4fbfaa';
  ellipse(ctx, x - 7, y - 7, 7, 5);
  ctx.fill();
  ellipse(ctx, x + 8, y + 8, 5, 4);
  ctx.fill();
}

const meadow = {
  name: '草原',
  still(ctx, w, h) {
    ctx.fillStyle = '#9be36b';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#86d457';
    for (let i = 0; i < 16; i++) {
      ellipse(ctx, ...place(i + 5, w * 1.1, h * 1.1), 45 + scatter(i) * 45, 22 + scatter(i + 9) * 20);
      ctx.fill();
    }
  },
  over(ctx, w, h, time) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4ea52e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 34; i++) {
      const [x, y] = place(i + 200, w, h);
      if (Math.hypot(x, y) < 75) continue; // 砲台のまわりは空ける
      const sway = Math.sin(time * 2 + x * 0.02) * 3;
      for (const [dx, dy] of [[-7, -13], [0, -18], [7, -13]]) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + dx + sway, y + dy);
      }
    }
    ctx.stroke();
    drawFlowers(ctx, w, h, time);
    ctx.restore();
  },
};

// 色ごとに1回で塗り、描画回数を抑える
function drawFlowers(ctx, w, h, time) {
  const petals = [];
  const hearts = [];
  for (let i = 0; i < 16; i++) {
    const [x, y] = place(i + 400, w, h);
    if (Math.hypot(x, y) < 80) continue;
    const turn = Math.sin(time * 1.5 + i) * 0.15;
    hearts.push([x, y]);
    for (let k = 0; k < 5; k++) {
      const a = (k * TAU) / 5 + turn;
      petals.push([x + Math.cos(a) * 7, y + Math.sin(a) * 7, i % 3 === 1]);
    }
  }
  const circles = (list, r) => {
    ctx.beginPath();
    for (const [x, y] of list) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
  };
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  circles(petals, 5.5);
  ctx.stroke();
  for (const [color, pink] of [['#fff', false], ['#ff9fc4', true]]) {
    ctx.fillStyle = color;
    circles(petals.filter(p => p[2] === pink), 5.5);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd400';
  circles(hearts, 5);
  ctx.fill();
}

const TILE = 66;

const toilet = {
  name: 'トイレ',
  still(ctx, w, h) {
    ctx.save();
    ctx.fillStyle = '#c3ecf5';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#b1e2ee';
    const cols = Math.ceil(w / TILE / 2);
    const rows = Math.ceil(h / TILE / 2);
    for (let i = -cols; i <= cols; i++) {
      for (let j = -rows; j <= rows; j++) {
        if ((i + j) % 2) ctx.fillRect((i - 0.5) * TILE, (j - 0.5) * TILE, TILE, TILE);
      }
    }
    ctx.strokeStyle = '#f2fcff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = -cols; i <= cols + 1; i++) {
      ctx.moveTo((i - 0.5) * TILE, -h / 2);
      ctx.lineTo((i - 0.5) * TILE, h / 2);
    }
    for (let j = -rows; j <= rows + 1; j++) {
      ctx.moveTo(-w / 2, (j - 0.5) * TILE);
      ctx.lineTo(w / 2, (j - 0.5) * TILE);
    }
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.fillStyle = '#ff9fb8';
    ellipse(ctx, 0, 4, 84, 76);
    fillStroke(ctx);
    ctx.strokeStyle = '#ffd3de';
    ctx.lineWidth = 6;
    ctx.setLineDash([9, 12]);
    ellipse(ctx, 0, 4, 71, 63);
    ctx.stroke();
    ctx.restore();
  },
  over(ctx, w, h, time) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const r = 6 + scatter(i) * 10;
      const range = h + r * 2;
      const risen = (scatter(i + 70) * range + time * 14 * (1 + scatter(i))) % range;
      const x = (scatter(i + 60) - 0.5) * w + Math.sin(time + i) * 8;
      ellipse(ctx, x, h / 2 + r - risen, r, r);
      fillStroke(ctx);
    }
  },
};

export const BACKGROUNDS = { comic, space, meadow, toilet };
