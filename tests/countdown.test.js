import test from 'node:test';
import assert from 'node:assert/strict';
import { countdownText, isCounting } from '../src/countdown.js';

test('3、2、1、Start! の順に出て消える', () => {
  assert.deepEqual([0, 0.79, 0.81, 1.61, 2.41, 3.5].map(countdownText), ['3', '3', '2', '1', 'Start!', '']);
});
test('Start! が出た時点で遊び始められる', () => {
  assert.equal(isCounting(0), true);
  assert.equal(isCounting(2.39), true);
  assert.equal(isCounting(2.41), false);
});
