import { STEP, MAX_FRAME } from './config.js';

// 経過時間を固定刻みの回数に直す。余りは acc として次の回へ持ち越す。
export function takeSteps(acc, dt) {
  const total = acc + Math.min(Math.max(dt, 0), MAX_FRAME);
  const steps = Math.floor(total / STEP + 1e-9);
  return { steps, acc: Math.max(0, total - steps * STEP) };
}
