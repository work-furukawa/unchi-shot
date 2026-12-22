import { COUNT_FROM, COUNT_SECONDS, START_SECONDS } from './config.js';

const TOTAL = COUNT_FROM * COUNT_SECONDS;

// elapsed は難易度を選んでからの秒数。一時停止中は進めない
export const isCounting = elapsed => elapsed < TOTAL;

export function countdownText(elapsed) {
  if (isCounting(elapsed)) return String(COUNT_FROM - Math.floor(elapsed / COUNT_SECONDS));
  return elapsed < TOTAL + START_SECONDS ? 'Start!' : '';
}
