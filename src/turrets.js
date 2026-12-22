// 砲台と弾の一覧。先頭が初期の砲台。どれも原点を中心に描く。見た目だけで、強さは変わらない。
//   draw(ctx, angle, kick, time)  砲台。kick は撃った反動で筒が下がる量
//   shot(ctx, angle, time)        弾
import { INK, LINE, RED, BLUE, ellipse, fillStroke, starPath } from './sprites.js';

function useInk(ctx, width = LINE) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
}

function box(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  fillStroke(ctx);
}

// angle の方向を右とみなして描く
function facing(ctx, angle, paint) {
  ctx.save();
  ctx.rotate(angle);
  paint();
  ctx.restore();
}

const classic = {
  name: 'スッポン砲',
  draw(ctx, angle, kick) {
    ctx.save();
    useInk(ctx);
    facing(ctx, angle, () => {
      ctx.fillStyle = BLUE;
      box(ctx, 5 - kick, -18, 50, 36, 5);
      ctx.fillStyle = '#fff';
      box(ctx, 47 - kick, -24, 16, 48, 5);
    });
    ctx.fillStyle = RED;
    ellipse(ctx, 0, 0, 36, 36);
    fillStroke(ctx);
    ctx.fillStyle = '#fff';
    ctx.lineWidth = 4;
    starPath(ctx, 20);
    fillStroke(ctx);
    ctx.restore();
  },
  shot(ctx, angle) {
    facing(ctx, angle, () => {
      useInk(ctx, 4);
      ctx.fillStyle = '#e8b06a';
      box(ctx, -42, -4.5, 36, 9, 3);
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.moveTo(-9, -7);
      ctx.quadraticCurveTo(-1, -16, 11, -16);
      ctx.lineTo(11, 16);
      ctx.quadraticCurveTo(-1, 16, -9, 7);
      ctx.closePath();
      fillStroke(ctx);
    });
  },
};

const ufo = {
  name: 'UFO',
  draw(ctx, angle, kick, time) {
    ctx.save();
    useInk(ctx);
    facing(ctx, angle, () => {
      ctx.fillStyle = '#6cf08a';
      box(ctx, 20 - kick, -9, 34, 18, 6);
      ellipse(ctx, 56 - kick, 0, 9, 13);
      fillStroke(ctx);
    });
    // 円盤
    ctx.fillStyle = '#c9d3e6';
    ellipse(ctx, 0, 8, 47, 24);
    fillStroke(ctx);
    ctx.fillStyle = '#9aa8c4';
    ctx.beginPath();
    ctx.ellipse(0, 8, 44, 21, 0, 0.15, Math.PI - 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.12 + i * 0.19);
      ctx.fillStyle = (i + Math.floor(time * 5)) % 2 ? '#ffd400' : RED;
      ellipse(ctx, Math.cos(a) * 36, 10 + Math.sin(a) * 14, 5, 5);
      fillStroke(ctx);
    }
    // ドームと宇宙人
    useInk(ctx, 5);
    ctx.fillStyle = '#a7ecff';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.bezierCurveTo(-26, -42, 26, -42, 26, 0);
    ctx.quadraticCurveTo(0, 12, -26, 0);
    ctx.closePath();
    fillStroke(ctx);
    ctx.lineWidth = 3;
    ctx.fillStyle = '#7be36b';
    ellipse(ctx, 0, -9, 13, 12);
    fillStroke(ctx);
    ctx.fillStyle = INK;
    for (const side of [-1, 1]) {
      ellipse(ctx, side * 5, -10, 3.2, 4.6);
      ctx.fill();
    }
    ctx.restore();
  },
  shot(ctx, angle) {
    facing(ctx, angle, () => {
      useInk(ctx, 4);
      ctx.fillStyle = '#6cf08a';
      box(ctx, -30, -7, 42, 14, 7);
      ctx.fillStyle = '#eaffef';
      ctx.beginPath();
      ctx.roundRect(-22, -2.5, 28, 5, 2.5);
      ctx.fill();
    });
  },
};

const tank = {
  name: '戦車',
  draw(ctx, angle, kick) {
    ctx.save();
    // キャタピラと車体は固定で、砲塔だけが回る
    useInk(ctx);
    ctx.fillStyle = '#4b4f45';
    box(ctx, -41, -36, 17, 72, 7);
    box(ctx, 24, -36, 17, 72, 7);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#8b9080';
    ctx.beginPath();
    for (let y = -24; y <= 24; y += 12) {
      for (const x of [-37, 28]) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + 9, y);
      }
    }
    ctx.stroke();
    useInk(ctx);
    ctx.fillStyle = '#7fa650';
    box(ctx, -27, -33, 54, 66, 9);
    facing(ctx, angle, () => {
      ctx.fillStyle = '#5f8a37';
      box(ctx, 10 - kick, -8, 46, 16, 3);
      box(ctx, 50 - kick, -12, 14, 24, 4);
    });
    ctx.fillStyle = '#96c060';
    ellipse(ctx, 0, 0, 24, 24);
    fillStroke(ctx);
    ctx.lineWidth = 3.5;
    ctx.fillStyle = '#fff';
    starPath(ctx, 13);
    fillStroke(ctx);
    ctx.restore();
  },
  shot(ctx, angle) {
    facing(ctx, angle, () => {
      useInk(ctx, 4);
      ctx.fillStyle = '#ffb52e';
      ctx.beginPath();
      ctx.moveTo(-18, -9);
      ctx.lineTo(0, -9);
      ctx.quadraticCurveTo(13, -8, 16, 0);
      ctx.quadraticCurveTo(13, 8, 0, 9);
      ctx.lineTo(-18, 9);
      ctx.closePath();
      fillStroke(ctx);
      ctx.fillStyle = RED;
      box(ctx, -22, -10, 8, 20, 2);
    });
  },
};

const CARDBOARD = '#d9a86c';

const paper = {
  name: 'トイレットペーパー',
  draw(ctx, angle, kick, time) {
    ctx.save();
    useInk(ctx);
    facing(ctx, angle, () => {
      ctx.fillStyle = CARDBOARD;
      box(ctx, 14 - kick, -13, 44, 26, 3);
      ctx.fillStyle = '#8a5a2b';
      ellipse(ctx, 58 - kick, 0, 6, 13);
      fillStroke(ctx);
    });
    // 垂れた紙
    const flutter = Math.sin(time * 5) * 4;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(-37, 0);
    ctx.quadraticCurveTo(-42, 26, -36 + flutter, 50);
    ctx.lineTo(-23 + flutter, 45);
    ctx.lineTo(-10 + flutter, 50);
    ctx.quadraticCurveTo(-14, 34, -8, 26);
    ctx.closePath();
    fillStroke(ctx);
    // ロール
    ellipse(ctx, 0, 0, 37, 37);
    fillStroke(ctx);
    ctx.strokeStyle = '#cfd8e3';
    ctx.lineWidth = 3;
    for (const r of [29, 22]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0.5, 5.2);
      ctx.stroke();
    }
    // 芯の顔
    useInk(ctx, 4);
    ctx.fillStyle = CARDBOARD;
    ellipse(ctx, 0, 0, 15, 15);
    fillStroke(ctx);
    ctx.fillStyle = INK;
    for (const side of [-1, 1]) {
      ellipse(ctx, side * 5.5, -2, 2.6, 3.6);
      ctx.fill();
    }
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 3, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  },
  shot(ctx, angle, time) {
    facing(ctx, angle, () => {
      useInk(ctx, 4);
      const flutter = Math.sin(time * 30) * 5;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(-4, -11);
      ctx.quadraticCurveTo(-22, -14, -42, -6 + flutter);
      ctx.lineTo(-38, 6 + flutter);
      ctx.quadraticCurveTo(-20, 0, -4, 11);
      ctx.closePath();
      fillStroke(ctx);
      ellipse(ctx, 0, 0, 13, 13);
      fillStroke(ctx);
      ctx.fillStyle = CARDBOARD;
      ellipse(ctx, 0, 0, 5, 5);
      fillStroke(ctx);
    });
  },
};

export const TURRETS = { classic, ufo, tank, paper };
