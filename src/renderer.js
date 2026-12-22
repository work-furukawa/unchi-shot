import { makeView } from './view.js';
import { foeRadius } from './rules.js';
import { SHAKE_LIFE, WORD_LIFE } from './effects.js';
import { INK, wobble, drawPoop, setWordFont, drawWord } from './sprites.js';

const MAX_DPR = 2;
const SHAKE_POWER = 10;
const MARGIN = SHAKE_POWER + 2; // 画面が揺れても端に隙間が出ないよう、背景を広めに描く

// skin は { background, turret }（BACKGROUNDS と TURRETS の要素）
export function createRenderer(canvas, skin) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const backdrop = document.createElement('canvas'); // 背景の動かない部分
  const stamps = new Map(); // 一度描いた絵の使い回し。画面サイズが変わるまで有効
  let view = null;

  function useWorld() {
    const k = canvas.width / view.w;
    ctx.setTransform(k, 0, 0, k, canvas.width / 2, canvas.height / 2);
  }

  function paintBackdrop() {
    const k = canvas.width / view.w;
    const w = view.w + MARGIN * 2;
    const h = view.h + MARGIN * 2;
    backdrop.width = Math.ceil(w * k);
    backdrop.height = Math.ceil(h * k);
    const c = backdrop.getContext('2d');
    c.setTransform(k, 0, 0, k, backdrop.width / 2, backdrop.height / 2);
    skin.background.still(c, w, h);
  }

  function drawBackground(time) {
    const w = view.w + MARGIN * 2;
    const h = view.h + MARGIN * 2;
    skin.background.under?.(ctx, w, h, time);
    ctx.drawImage(backdrop, -w / 2, -h / 2, w, h);
    skin.background.over?.(ctx, w, h, time);
  }

  function drawBullet(bullet, time) {
    ctx.save();
    ctx.translate(bullet.x, bullet.y);
    skin.turret.shot(ctx, bullet.angle, time);
    ctx.restore();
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
    setSkin(next) {
      skin = next;
      if (view) paintBackdrop();
    },

    resize(cssW, cssH) {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      view = makeView(cssW, cssH);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      stamps.clear();
      paintBackdrop();
      return view;
    },

    // game が null のときは背景だけを描く
    draw(game, fx, time, { reducedMotion }) {
      const motionTime = reducedMotion ? 0 : time;
      useWorld();
      if (fx.shake > 0) {
        const power = (fx.shake / SHAKE_LIFE) * SHAKE_POWER;
        ctx.translate(Math.sin(time * 90) * power, Math.cos(time * 71) * power);
      }
      drawBackground(motionTime);
      drawBits(ctx, fx.bits);
      if (game) {
        for (const b of game.bullets) drawBullet(b, motionTime);
        skin.turret.draw(ctx, game.aim, fx.kick, motionTime);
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
