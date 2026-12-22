// ゲームのルール。DOMには触れず、状態を STEP 秒ずつ進めて出来事（Event）の配列を返す。
// 座標は論理単位で、原点は砲台の中心。
import {
  FOES, DIFFICULTIES, TURRET_R, BULLET_R, BULLET_SPEED, LIVES, DEAD_ZONE, MAX_FOES,
  FIRST_SPAWN, SPAWN_JITTER, MIX_START, MIX_END, MIX_SECONDS, STEP,
} from './config.js';

export function createGame({ difficultyId, view, rng }) {
  const difficulty = DIFFICULTIES.find(d => d.id === difficultyId);
  if (!difficulty) throw new Error(`unknown difficulty: ${difficultyId}`);
  return {
    difficulty, view, rng,
    t: 0, lives: LIVES, score: 0, over: false,
    aim: -Math.PI / 2,
    foes: [], bullets: [],
    spawnIn: FIRST_SPAWN, nextId: 1,
  };
}

export const foeRadius = foe => FOES[foe.hp].radius;
export const baseSpeed = (difficulty, t) => difficulty.speed0 + difficulty.speedGrow * t;
export const spawnRate = (difficulty, t) => difficulty.rate0 + difficulty.rateGrow * t;

export function typeWeights(t) {
  const k = Math.min(1, t / MIX_SECONDS);
  return MIX_START.map((from, i) => from + (MIX_END[i] - from) * k);
}

export function resize(game, view) {
  game.view = view;
}

export function fire(game, x, y) {
  if (game.over) return [];
  if (Math.hypot(x, y) > DEAD_ZONE) game.aim = Math.atan2(y, x);
  game.bullets.push({ x: 0, y: 0, angle: game.aim });
  return [{ type: 'shot', angle: game.aim }];
}

export function step(game) {
  if (game.over) return [];
  const events = [];
  game.t += STEP;
  spawn(game);
  moveFoes(game);
  moveBullets(game, events);
  hitTurret(game, events);
  return events;
}

function spawn(game) {
  game.spawnIn -= STEP;
  if (game.spawnIn > 0 || game.foes.length >= MAX_FOES) return;
  const type = pickType(game);
  const angle = game.rng() * Math.PI * 2;
  const r = FOES[type].radius;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dist = Math.min(
    (game.view.w / 2 + r) / Math.abs(cos),
    (game.view.h / 2 + r) / Math.abs(sin),
  );
  game.foes.push({ id: game.nextId++, type, hp: type, x: cos * dist, y: sin * dist, bornAt: game.t });
  const jitter = 1 + (game.rng() * 2 - 1) * SPAWN_JITTER;
  game.spawnIn = jitter / spawnRate(game.difficulty, game.t);
}

function pickType(game) {
  const weights = typeWeights(game.t);
  let pick = game.rng() * (weights[0] + weights[1] + weights[2]);
  for (let i = 0; i < 2; i++) {
    pick -= weights[i];
    if (pick < 0) return i + 1;
  }
  return 3;
}

function moveFoes(game) {
  const speed = baseSpeed(game.difficulty, game.t);
  for (const foe of game.foes) {
    const dist = Math.hypot(foe.x, foe.y);
    if (dist === 0) continue;
    const k = Math.max(0, 1 - (speed * FOES[foe.type].speedMul * STEP) / dist);
    foe.x *= k;
    foe.y *= k;
  }
}

function moveBullets(game, events) {
  const maxX = game.view.w / 2 + BULLET_R;
  const maxY = game.view.h / 2 + BULLET_R;
  game.bullets = game.bullets.filter(bullet => {
    const dx = Math.cos(bullet.angle) * BULLET_SPEED * STEP;
    const dy = Math.sin(bullet.angle) * BULLET_SPEED * STEP;
    const foe = firstFoeOnPath(game.foes, bullet, dx, dy);
    if (foe) {
      damageFoe(game, foe, events);
      return false;
    }
    bullet.x += dx;
    bullet.y += dy;
    return Math.abs(bullet.x) <= maxX && Math.abs(bullet.y) <= maxY;
  });
}

// 弾が今回進む線分に、最初に触れる敵を返す
function firstFoeOnPath(foes, bullet, dx, dy) {
  let best = null;
  let bestEntry = Infinity;
  let bestDist = Infinity;
  for (const foe of foes) {
    const entry = entryPoint(foe.x - bullet.x, foe.y - bullet.y, dx, dy, foeRadius(foe) + BULLET_R);
    if (entry === null) continue;
    const dist = Math.hypot(foe.x - bullet.x, foe.y - bullet.y);
    if (entry < bestEntry || (entry === bestEntry && dist < bestDist)) {
      best = foe;
      bestEntry = entry;
      bestDist = dist;
    }
  }
  return best;
}

// 原点から (dx, dy) への線分が、中心 (cx, cy)・半径 r の円に入る位置（0〜1）。触れなければ null
function entryPoint(cx, cy, dx, dy, r) {
  const c = cx * cx + cy * cy - r * r;
  if (c <= 0) return 0;
  const a = dx * dx + dy * dy;
  const b = cx * dx + cy * dy;
  const disc = b * b - a * c;
  if (disc < 0) return null;
  const s = (b - Math.sqrt(disc)) / a;
  return s >= 0 && s <= 1 ? s : null;
}

function damageFoe(game, foe, events) {
  const { x, y, id, type: foeType } = foe;
  foe.hp--;
  if (foe.hp > 0) {
    events.push({ type: 'hit', id, x, y, foeType, hpLeft: foe.hp });
    return;
  }
  const { points } = FOES[foeType];
  game.foes.splice(game.foes.indexOf(foe), 1);
  game.score += points;
  events.push({ type: 'kill', x, y, foeType, points });
}

function hitTurret(game, events) {
  game.foes = game.foes.filter(foe => {
    if (game.over || Math.hypot(foe.x, foe.y) > foeRadius(foe) + TURRET_R) return true;
    game.lives--;
    events.push({ type: 'damage', x: foe.x, y: foe.y, livesLeft: game.lives });
    if (game.lives === 0) {
      game.over = true;
      events.push({ type: 'gameover', score: game.score });
    }
    return false;
  });
}
