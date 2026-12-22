import { makeView } from './view.js';
import { foeRadius } from './rules.js';
import { SHAKE_LIFE, WORD_LIFE } from './effects.js';
import {
  INK, wobble, drawPoop, drawTurret, drawPlunger, drawRays, drawDots, setWordFont, drawWord,
} from './sprites.js';

const MAX_DPR = 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const dots = document.createElement('canvas');
  const stamps = new Map(); // 一度描いた絵の使い回し。画面サイズが変わるまで有効
  let view = null;

  function useWorld(context) {
    const k = canvas.width / view.w;
    context.setTransform(k, 0, 0, k, canvas.width / 2, canvas.height / 2);
  }

  // 原点を中心に描く絵を、一度だけ小さなキャンバスに描いてから貼る。
  // 太い縁取りの描画は重く、毎回描くと敵や擬音が増えたときにコマ落ちする。
  function stamp(key, halfW, halfH, paint) {
    let s = stamps.get(key);
    if (!s) {
      const k = canvas.width / view.w;
      const image = document.createElement('canvas');
      image.width = Math.ceil(halfW * 2 * k);
      image.height = Math.ceil(halfH * 2 * k);
      const c = image.getContext('2d');
      c.setTransform(k, 0, 0, k, image.width / 2, image.height / 2);
      paint(c);
      s = { image, w: image.width / k, h: image.height / k };
      stamps.set(key, s);
    }
    ctx.drawImage(s.image, -s.w / 2, -s.h / 2, s.w, s.h);
  }

  function drawFoe(foe, time, flash) {
    const r = foeRadius(foe);
    const half = r * 1.1 + 10;
    ctx.save();
    ctx.translate(foe.x, foe.y);
    wobble(ctx, time + foe.id);
    stamp(`foe:${foe.hp}:${flash}`, half, half, c => drawPoop(c, r, foe.hp, flash));
    ctx.restore();
  }

  function drawFloatingWord(word) {
    const pop = 1 + Math.max(0, word.life - (WORD_LIFE - 0.15)) * 4;
    setWordFont(ctx, word.size);
    const halfW = ctx.measureText(word.text).width / 2 + 16;
    const halfH = word.size;
    ctx.save();
    ctx.globalAlpha = Math.min(1, word.life * 4);
    ctx.translate(
      clamp(word.x, view.w / 2 - halfW * pop),
      clamp(word.y, view.h / 2 - halfH * pop),
    );
    ctx.rotate(word.tilt);
    ctx.scale(pop, pop);
    stamp(`word:${word.size}:${word.text}`, halfW, halfH, c => {
      setWordFont(c, word.size);
      drawWord(c, word.text);
    });
    ctx.restore();
  }

  return {
    resize(cssW, cssH) {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      view = makeView(cssW, cssH);
      canvas.width = dots.width = Math.round(cssW * dpr);
      canvas.height = dots.height = Math.round(cssH * dpr);
      stamps.clear();
      const dotsCtx = dots.getContext('2d');
      useWorld(dotsCtx);
      drawDots(dotsCtx, view.w, view.h);
      return view;
    },

    // game が null のときは背景だけを描く
    draw(game, fx, time, { reducedMotion }) {
      useWorld(ctx);
      if (fx.shake > 0) {
        const power = (fx.shake / SHAKE_LIFE) * 10;
        ctx.translate(Math.sin(time * 90) * power, Math.cos(time * 71) * power);
      }
      drawRays(ctx, Math.hypot(view.w, view.h) / 2 + 20, reducedMotion ? 0 : time * 0.12);
      ctx.drawImage(dots, -view.w / 2, -view.h / 2, view.w, view.h);
      drawBits(ctx, fx.bits);
      if (game) {
        for (const b of game.bullets) drawPlunger(ctx, b.x, b.y, b.angle);
        drawTurret(ctx, game.aim, fx.kick);
        for (const foe of game.foes) drawFoe(foe, time, fx.flash.has(foe.id));
      }
      for (const word of fx.words) drawFloatingWord(word);
    },
  };
}

function drawBits(ctx, bits) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (const b of bits) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.life * 2.5);
    ctx.translate(b.x, b.y);
    ctx.rotate(b.spin);
    ctx.fillStyle = b.color;
    ctx.fillRect(-b.size / 2, -b.size / 2, b.size, b.size);
    ctx.strokeRect(-b.size / 2, -b.size / 2, b.size, b.size);
    ctx.restore();
  }
}

// 中央から ±limit の範囲に収める
const clamp = (v, limit) => Math.min(Math.max(v, -limit), limit);
