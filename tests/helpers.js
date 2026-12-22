import { createGame, step } from '../src/rules.js';
import { makeView } from '../src/view.js';
import { STEP } from '../src/config.js';
import { seeded } from '../tools/random.js';

export { seeded };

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
