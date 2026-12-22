// 破片・擬音・揺れなど、ルールに影響しない見た目だけの状態。
const MAX_BITS = 300;
const MAX_WORDS = 6;
const BIT_LIFE = 0.7;
export const WORD_LIFE = 0.8;
export const SHAKE_LIFE = 0.25;
const FLASH_LIFE = 0.07;
const KICK = 14;
const GRAVITY = 250;

const BIT_COLORS = ['#ff3b30', '#ffffff', '#19b5fe', '#ffd400'];
const KILL_WORDS = ['ブリッ!', 'ドバッ!', 'スポーン!', 'ブボッ!', 'プリリッ!'];

export function createEffects({ rng, reducedMotion }) {
  return { rng, reducedMotion, bits: [], words: [], shake: 0, kick: 0, flash: new Map() };
}

export function applyEvents(fx, events) {
  for (const e of events) {
    if (e.type === 'shot') {
      fx.kick = KICK;
    } else if (e.type === 'hit') {
      fx.flash.set(e.id, FLASH_LIFE);
      burst(fx, e.x, e.y, 6, 150);
    } else if (e.type === 'kill') {
      burst(fx, e.x, e.y, 22, 330);
      addWord(fx, e.x, e.y, KILL_WORDS[Math.floor(fx.rng() * KILL_WORDS.length)], 30 + e.foeType * 5);
    } else if (e.type === 'damage') {
      burst(fx, e.x, e.y, 22, 260);
      addWord(fx, e.x, e.y, 'ベチャッ!', 52);
      if (!fx.reducedMotion) fx.shake = SHAKE_LIFE;
    }
  }
  if (fx.bits.length > MAX_BITS) fx.bits.splice(0, fx.bits.length - MAX_BITS);
  if (fx.words.length > MAX_WORDS) fx.words.splice(0, fx.words.length - MAX_WORDS);
}

function burst(fx, x, y, count, power) {
  for (let i = 0; i < count; i++) {
    const angle = fx.rng() * Math.PI * 2;
    const speed = 60 + fx.rng() * power;
    fx.bits.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      spin: angle,
      size: 5 + fx.rng() * 8,
      color: BIT_COLORS[i % BIT_COLORS.length],
      life: BIT_LIFE,
    });
  }
}

function addWord(fx, x, y, text, size) {
  fx.words.push({ x, y, text, size, tilt: (fx.rng() - 0.5) * 0.5, life: WORD_LIFE });
}

export function updateEffects(fx, dt) {
  for (const b of fx.bits) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += GRAVITY * dt;
    b.spin += 8 * dt;
    b.life -= dt;
  }
  fx.bits = fx.bits.filter(b => b.life > 0);
  for (const w of fx.words) {
    w.y -= 30 * dt;
    w.life -= dt;
  }
  fx.words = fx.words.filter(w => w.life > 0);
  for (const [id, left] of fx.flash) {
    if (left <= dt) fx.flash.delete(id);
    else fx.flash.set(id, left - dt);
  }
  fx.shake = Math.max(0, fx.shake - dt);
  fx.kick *= Math.exp(-10 * dt);
}
