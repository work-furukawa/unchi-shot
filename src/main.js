import { DIFFICULTIES, LIVES } from './config.js';
import { toWorld } from './view.js';
import { createGame, step, fire, resize } from './rules.js';
import { takeSteps } from './loop.js';
import { countdownText, isCounting } from './countdown.js';
import { createStore } from './storage.js';
import { createEffects, applyEvents, updateEffects } from './effects.js';
import { createRenderer } from './renderer.js';
import { drawPoop } from './sprites.js';
import { createAudio } from './audio.js';
import { attachInput } from './input.js';

const TITLE_LOCK_MS = 400; // 「難易度を選ぶ」「やめる」の2回押しで、下に現れた難易度を選ばないための待ち時間
const RESULT_LOCK_MS = 800; // 連打の勢いで結果画面のボタンを押さないための待ち時間

const $ = id => document.getElementById(id);
const stage = $('stage');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const store = createStore(openLocalStorage());
const audio = createAudio(window.AudioContext ?? window.webkitAudioContext);
const renderer = createRenderer(stage);

let view = null;
let game = null;
let fx = newEffects();
let screen = 'title';
let sinceStart = 0; // 難易度を選んでからの秒数（カウントダウン用）
let acc = 0;
let last = 0;
let lockTimer = 0;
let titleShownAt = -Infinity;

function openLocalStorage() {
  try {
    return window.localStorage;
  } catch {
    return null; // 設定で保存が禁止されていると、参照だけで例外になる
  }
}

function newEffects() {
  return createEffects({ rng: Math.random, reducedMotion: motion.matches });
}

// ---- 画面切り替え ----

function show(next) {
  screen = next;
  document.body.dataset.screen = next;
  $('title-screen').hidden = next !== 'title';
  $('pause-screen').hidden = next !== 'paused';
  $('result-screen').hidden = next !== 'result';
  $('hud').hidden = next === 'title' || next === 'result';
  $('pause').hidden = next !== 'playing';
  $('countdown').hidden = next !== 'playing' || !$('countdown').textContent;
  // 隠れたボタンにフォーカスが残ると、プレイ中のSpaceやEnterで押されてしまう
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

function startGame(difficultyId) {
  audio.unlock();
  game = createGame({ difficultyId, view, rng: Math.random });
  fx = newEffects();
  acc = 0;
  sinceStart = 0;
  updateHud();
  show('playing');
  showCountdown(countdownText(0));
}

function pause() {
  if (screen !== 'playing') return;
  fx.shake = 0; // 停止中は演出が進まないため、残すと揺れ続ける
  show('paused');
}

function resume() {
  if (screen !== 'paused') return;
  audio.unlock();
  acc = 0;
  show('playing');
}

function toTitle() {
  game = null;
  $('countdown').textContent = '';
  fx = newEffects();
  updateDifficulties();
  titleShownAt = performance.now();
  show('title');
}

function finish() {
  const { id, label } = game.difficulty;
  const isRecord = store.submit(id, game.score);
  $('result-score').textContent = game.score;
  $('result-difficulty').textContent = label;
  $('result-best').textContent = store.getBest(id);
  $('new-record').hidden = !isRecord;
  if (isRecord) audio.play('record');
  show('result');

  const buttons = [$('retry'), $('to-title')];
  for (const b of buttons) b.disabled = true;
  clearTimeout(lockTimer);
  lockTimer = setTimeout(() => {
    for (const b of buttons) b.disabled = false;
  }, RESULT_LOCK_MS);
}

// ---- 表示 ----

function updateHud() {
  $('score').textContent = game.score;
  const lives = $('lives');
  lives.setAttribute('role', 'img');
  lives.setAttribute('aria-label', `残りライフ${game.lives}`);
  lives.replaceChildren(...Array.from({ length: LIVES }, (_, i) => {
    const heart = document.createElement('span');
    heart.textContent = '♥\uFE0E'; // 絵文字ではなく文字として表示し、色を付ける
    heart.classList.toggle('lost', i >= game.lives);
    return heart;
  }));
}

function showCountdown(text) {
  const label = $('countdown');
  if (label.textContent === text) return;
  label.textContent = text;
  label.classList.toggle('start', text === 'Start!');
  // いったん隠して表示し直し、数字ごとに弾む動きを最初から再生する
  label.hidden = true;
  void label.offsetWidth;
  label.hidden = !text;
  if (text) audio.play(text === 'Start!' ? 'start' : 'count');
}

function buildDifficulties() {
  for (const { id, label } of DIFFICULTIES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn';
    button.dataset.difficulty = id;
    const best = document.createElement('small');
    button.append(label, best);
    button.addEventListener('click', () => {
      if (performance.now() - titleShownAt >= TITLE_LOCK_MS) startGame(id);
    });
    $('difficulties').append(button);
  }
  updateDifficulties();
}

function updateDifficulties() {
  for (const button of document.querySelectorAll('[data-difficulty]')) {
    button.querySelector('small').textContent = `ベスト ${store.getBest(button.dataset.difficulty) || '−'}`;
  }
}

function applySound() {
  const on = store.getSound();
  audio.setEnabled(on);
  for (const button of document.querySelectorAll('[data-sound]')) {
    button.textContent = on ? '音 オン' : '音 オフ';
    button.setAttribute('aria-pressed', String(on));
  }
}

function drawHero() {
  const ctx = $('hero').getContext('2d');
  ctx.translate(160, 170);
  ctx.scale(2.8, 2.8);
  drawPoop(ctx, 46, 2, false);
}

// ---- 進行 ----

function handle(events) {
  if (events.length === 0) return;
  applyEvents(fx, events);
  for (const e of events) {
    audio.play(e.type);
    if (e.type === 'damage') navigator.vibrate?.(80);
  }
  if (events.some(e => e.type === 'kill' || e.type === 'damage')) updateHud();
  if (game.over) finish();
}

function frame(ms) {
  const now = ms / 1000;
  const dt = Math.min(Math.max(now - last, 0), 0.1);
  last = now;
  if (screen === 'playing') {
    sinceStart += dt;
    showCountdown(countdownText(sinceStart));
  }
  if (screen === 'playing' && !isCounting(sinceStart)) {
    const next = takeSteps(acc, dt);
    acc = next.acc;
    const events = [];
    for (let i = 0; i < next.steps; i++) events.push(...step(game));
    handle(events);
  }
  if (screen !== 'paused') updateEffects(fx, dt);
  renderer.draw(game, fx, now, { reducedMotion: motion.matches });
  requestAnimationFrame(frame);
}

function fitStage() {
  if (stage.clientWidth === 0 || stage.clientHeight === 0) return;
  view = renderer.resize(stage.clientWidth, stage.clientHeight);
  if (game) resize(game, view);
}

// ---- 操作 ----

attachInput(stage, (cssX, cssY) => {
  if (screen !== 'playing' || isCounting(sinceStart)) return;
  audio.unlock();
  const { x, y } = toWorld(view, cssX, cssY);
  handle(fire(game, x, y));
});
// 別の指が画面に触れていると click は届かないので、押した瞬間にも反応する。click はキーボード用
attachInput($('pause'), pause);
$('pause').addEventListener('click', pause);
$('resume').addEventListener('click', resume);
$('quit').addEventListener('click', toTitle);
$('retry').addEventListener('click', () => startGame(game.difficulty.id));
$('to-title').addEventListener('click', toTitle);
for (const button of document.querySelectorAll('[data-sound]')) {
  button.addEventListener('click', () => {
    store.setSound(!store.getSound());
    applySound();
  });
}
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.repeat) return;
  if (screen === 'playing') pause();
  else resume();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
window.addEventListener('blur', pause);
window.addEventListener('resize', fitStage);

buildDifficulties();
applySound();
drawHero();
fitStage();
requestAnimationFrame(frame);
