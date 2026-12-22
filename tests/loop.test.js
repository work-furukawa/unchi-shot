import test from 'node:test';
import assert from 'node:assert/strict';
import { takeSteps } from '../src/loop.js';

test('takeSteps: 端数を持ち越す', () => {
  const r = takeSteps(0, 0.025);
  assert.equal(r.steps, 1);
  assert.ok(Math.abs(r.acc - (0.025 - 1 / 60)) < 1e-9);
});
test('takeSteps: 長い停止は0.1秒分だけ進む', () => {
  assert.equal(takeSteps(0, 30).steps, 6);
});
