// 人間に近い模擬プレイヤーで遊び、難易度ごとの平均生存時間を測る。
// 使い方: node tools/simulate.js
import { pathToFileURL } from 'node:url';
import { DIFFICULTIES, FOES, TURRET_R, BULLET_SPEED, STEP } from '../src/config.js';
import { createGame, step, fire, foeRadius, baseSpeed } from '../src/rules.js';
import { makeView } from '../src/view.js';
import { seeded } from './random.js';

const REACTION = 0.3; // 敵が画面に入ってから狙えるまでの秒数
const AIM_ERROR = 8; // 敵の位置での狙いの誤差（標準偏差）
const MAX_SECONDS = 600;
const VIEWS = [makeView(400, 866), makeView(711, 400)];

export function simulate({ difficultyId, shotsPerSec, seed, view }) {
  const game = createGame({ difficultyId, view, rng: seeded(seed) });
  const rng = seeded(seed + 100000);
  const seenAt = new Map();
  let inFlight = []; // 撃ったがまだ届いていない弾
  let cooldown = 0;
  while (!game.over && game.t < MAX_SECONDS) {
    step(game);
    cooldown -= STEP;
    inFlight = inFlight.filter(shot => shot.until > game.t);
    for (const foe of game.foes) {
      if (!seenAt.has(foe.id) && isVisible(foe, view)) seenAt.set(foe.id, game.t);
    }
    if (cooldown > 0) continue;
    const target = mostUrgent(game, seenAt, inFlight);
    if (!target) continue;
    fire(game, target.x + gaussian(rng) * AIM_ERROR, target.y + gaussian(rng) * AIM_ERROR);
    inFlight.push({ id: target.id, until: game.t + Math.hypot(target.x, target.y) / BULLET_SPEED });
    cooldown = 1 / shotsPerSec;
  }
  return game.t;
}

export function averageSeconds(difficultyId, shotsPerSec, runs) {
  let total = 0;
  for (let seed = 0; seed < runs; seed++) {
    total += simulate({ difficultyId, shotsPerSec, seed, view: VIEWS[seed % VIEWS.length] });
  }
  return total / runs;
}

const isVisible = (foe, view) => Math.abs(foe.x) < view.w / 2 && Math.abs(foe.y) < view.h / 2;

// 砲台に最も早く着く敵。すでに倒せるだけの弾を向けた敵は除く
function mostUrgent(game, seenAt, inFlight) {
  let best = null;
  let bestTime = Infinity;
  for (const foe of game.foes) {
    if (!(game.t - seenAt.get(foe.id) >= REACTION)) continue;
    if (inFlight.filter(shot => shot.id === foe.id).length >= foe.hp) continue;
    const gap = Math.hypot(foe.x, foe.y) - foeRadius(foe) - TURRET_R;
    const time = gap / (baseSpeed(game.difficulty, game.t) * FOES[foe.type].speedMul);
    if (time < bestTime) {
      best = foe;
      bestTime = time;
    }
  }
  return best;
}

const gaussian = rng => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const { id, targetSec } of DIFFICULTIES) {
    const [slow, fast] = [3.5, 6].map(rate => averageSeconds(id, rate, 100).toFixed(0));
    console.log(`${id.padEnd(7)} 目標${targetSec}秒  毎秒3.5発: ${slow}秒  毎秒6発: ${fast}秒`);
  }
}
