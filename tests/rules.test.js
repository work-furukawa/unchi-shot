import test from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTIES } from '../src/config.js';
import { makeView } from '../src/view.js';
import {
  createGame, fire, step, resize, foeRadius, baseSpeed, spawnRate, typeWeights,
} from '../src/rules.js';
import { game, foe, run, seeded } from './helpers.js';

for (const type of [1, 2, 3]) test(`種類${type}は${type}発で倒れ${type}点`, () => {
  const g = game({ foes: [foe(type, 0, -150)] });
  for (let i = 1; i <= type; i++) {
    assert.equal(g.score, 0);
    fire(g, 0, -100);
    run(g, 0.3);
  }
  assert.equal(g.foes.length, 0);
  assert.equal(g.score, type);
});
test('当たるたびに縮み、速度は元の種類のまま', () => {
  const g = game({ foes: [foe(3, 0, -300)] });
  fire(g, 0, -100); run(g, 0.4);
  assert.equal(foeRadius(g.foes[0]), 33);
  const y = g.foes[0].y; step(g);
  assert.ok(Math.abs(g.foes[0].y - y - baseSpeed(g.difficulty, g.t) * 0.8 / 60) < 1e-6);
});
test('重なった敵は手前の1体だけに当たる', () => {
  const g = game({ foes: [foe(1, 0, -200), foe(1, 0, -160)] });
  fire(g, 0, -100); run(g, 0.4);
  assert.deepEqual(g.foes.map(f => f.y < -170), [true]);
});
test('1ステップの移動の途中にいる敵をすり抜けない', () => {
  // 半径の合計35をかすめる位置。始点・終点だけの判定では外れる
  const g = game({ foes: [foe(1, 34.9, -157.5)], bullets: [{ x: 0, y: -150, angle: -Math.PI / 2 }] });
  assert.equal(step(g).filter(e => e.type === 'kill').length, 1);
});
test('連続5発は5発とも出る', () => {
  const g = game(); for (let i = 0; i < 5; i++) fire(g, 100, 0);
  assert.equal(g.bullets.length, 5);
});
test('中心付近のタップは直前の向き、最初は真上', () => {
  const g = game();
  assert.equal(fire(g, 3, 3)[0].angle, -Math.PI / 2);
  fire(g, 100, 0);
  assert.equal(fire(g, -3, 0)[0].angle, 0);
});
test('3回ぶつかると終了し、得点は入らない', () => {
  const g = game({ foes: [foe(1, 50, 0), foe(2, -60, 0), foe(3, 0, 70), foe(1, 0, -50)] });
  const ev = run(g, 1);
  assert.equal(g.lives, 0); assert.equal(g.over, true); assert.equal(g.score, 0);
  assert.equal(ev.filter(e => e.type === 'gameover').length, 1);
  assert.deepEqual(fire(g, 100, 0), []); assert.deepEqual(step(g), []);
});
test('同じステップなら命中が衝突より先', () => {
  const g = game({ foes: [foe(1, 0, -60.5)], bullets: [{ x: 0, y: -30, angle: -Math.PI / 2 }] });
  step(g);
  assert.equal(g.lives, 3); assert.equal(g.score, 1);
});
test('速度と出現数は時間とともに増える', () => {
  for (const d of DIFFICULTIES) {
    assert.ok(baseSpeed(d, 60) > baseSpeed(d, 0)); assert.ok(spawnRate(d, 60) > spawnRate(d, 0));
  }
});
test('難しいほど速く、多い', () => {
  for (const t of [0, 60, 120]) for (let i = 1; i < DIFFICULTIES.length; i++) {
    assert.ok(baseSpeed(DIFFICULTIES[i], t) > baseSpeed(DIFFICULTIES[i - 1], t));
    assert.ok(spawnRate(DIFFICULTIES[i], t) > spawnRate(DIFFICULTIES[i - 1], t));
  }
});
test('種類の割合', () => {
  assert.deepEqual(typeWeights(0), [70, 25, 5]);
  assert.deepEqual(typeWeights(45), [55, 30, 15]);
  assert.deepEqual(typeWeights(500), [40, 35, 25]);
});
test('最初の敵は0.5秒後に画面のすぐ外へ出る', () => {
  const g = createGame({ difficultyId: 'easy', view: makeView(400, 800), rng: seeded(1) });
  run(g, 0.45); assert.equal(g.foes.length, 0);
  run(g, 0.1); assert.equal(g.foes.length, 1);
  const f = g.foes[0], r = foeRadius(f);
  assert.ok(Math.abs(f.x) > 200 + r - 6 || Math.abs(f.y) > 400 + r - 6);
});
test('同時60体を超えない', () => {
  const g = game({ spawnIn: 0, foes: Array.from({ length: 60 }, () => foe(1, 0, -5000)) });
  run(g, 1); assert.equal(g.foes.length, 60);
});
test('画面を回転しても敵の相対位置は変わらない', () => {
  const g = game({ foes: [foe(1, 0, -350)] });
  resize(g, makeView(800, 400));
  assert.deepEqual([g.foes[0].x, g.foes[0].y], [0, -350]);
  assert.equal(g.view.w, 800);
});
test('倒した・当たった・ぶつかったを出来事で知らせる', () => {
  const g = game({ foes: [foe(2, 0, -150)] });
  const id = g.foes[0].id;
  fire(g, 0, -100);
  const hit = run(g, 0.3).find(e => e.type === 'hit');
  assert.equal(hit.id, id); assert.equal(hit.hpLeft, 1); assert.equal(hit.foeType, 2);
  fire(g, 0, -100);
  const kill = run(g, 0.3).find(e => e.type === 'kill');
  assert.equal(kill.points, 2); assert.equal(kill.foeType, 2);
  g.foes.push(foe(1, 50, 0));
  assert.equal(step(g).find(e => e.type === 'damage').livesLeft, 2);
});
test('画面の外へ出た弾は消える', () => {
  const g = game(); fire(g, 100, 0); run(g, 0.5);
  assert.equal(g.bullets.length, 0);
});
