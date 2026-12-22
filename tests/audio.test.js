import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../src/audio.js';

const NAMES = ['shot', 'hit', 'kill', 'damage', 'gameover', 'record', 'count', 'start'];

test('音声に対応しない環境でも例外を出さない', () => {
  const a = createAudio(undefined);
  assert.doesNotThrow(() => {
    a.unlock(); a.setEnabled(true); for (const n of NAMES) a.play(n);
  });
});
test('音声の開始に失敗しても例外を出さない', () => {
  const a = createAudio(class { constructor() { throw new Error('no device'); } });
  assert.doesNotThrow(() => { a.unlock(); a.play('kill'); });
});
