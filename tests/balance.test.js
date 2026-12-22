import test from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTIES } from '../src/config.js';
import { averageSeconds } from '../tools/simulate.js';

test('平均時間が目標の±15%で、難しいほど短い', () => {
  const avg = DIFFICULTIES.map(d => averageSeconds(d.id, 3.5, 100));
  DIFFICULTIES.forEach((d, i) => assert.ok(Math.abs(avg[i] - d.targetSec) <= d.targetSec * 0.15, `${d.id}: ${avg[i]}`));
  for (let i = 1; i < avg.length; i++) assert.ok(avg[i] < avg[i - 1]);
});
