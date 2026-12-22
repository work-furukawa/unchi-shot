import { createGame, step } from '../src/rules.js';
import { makeView } from '../src/view.js';
import { STEP } from '../src/config.js';

// 固定シードの乱数（mulberry32）
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let foeId = 1000;
export const foe = (type, x, y) => ({ id: foeId++, type, hp: type, x, y, bornAt: 0 });

// 自然には敵が湧かないゲーム
export function game(over = {}) {
  const g = createGame({ difficultyId: 'easy', view: makeView(400, 800), rng: seeded(1) });
  return Object.assign(g, { spawnIn: Infinity }, over);
}

export function run(g, seconds) {
  const events = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) events.push(...step(g));
  return events;
}
