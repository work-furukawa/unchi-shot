// ゲームの数値はすべてここに置く。長さは「画面の短辺 = 400」の論理単位、時間は秒。

// キーは種類（= 初期HP）。1: 小、2: 中、3: 大
export const FOES = {
  1: { points: 1, radius: 23, speedMul: 1.15 },
  2: { points: 2, radius: 33, speedMul: 1.0 },
  3: { points: 3, radius: 46, speedMul: 0.8 },
};

// 速度 = speed0 + speedGrow * t、出現数/秒 = rate0 + rateGrow * t
export const DIFFICULTIES = [
  { id: 'easy', label: 'EASY', speed0: 45, speedGrow: 0.3, rate0: 0.6, rateGrow: 0.01, targetSec: 150 },
  { id: 'normal', label: 'NORMAL', speed0: 55, speedGrow: 0.4, rate0: 0.7, rateGrow: 0.011, targetSec: 120 },
  { id: 'hard', label: 'HARD', speed0: 70, speedGrow: 0.5, rate0: 0.85, rateGrow: 0.0145, targetSec: 90 },
  { id: 'super', label: 'SUPER', speed0: 85, speedGrow: 0.6, rate0: 1.0, rateGrow: 0.0155, targetSec: 75 },
  { id: 'hell', label: 'HELL', speed0: 100, speedGrow: 0.7, rate0: 1.1, rateGrow: 0.0165, targetSec: 65 },
];

export const SHORT_SIDE = 400;
export const TURRET_R = 37;
export const BULLET_R = 12;
export const BULLET_SPEED = 900;
export const LIVES = 3;
export const DEAD_ZONE = 10;

export const MAX_FOES = 60;
export const FIRST_SPAWN = 0.5;
export const SPAWN_JITTER = 0.2;

// 種類の割合（小、中、大）。MIX_SECONDS かけて START から END へ変わる
export const MIX_START = [70, 25, 5];
export const MIX_END = [40, 35, 25];
export const MIX_SECONDS = 90;

// 開始前のカウントダウン。Start! が出ると同時に始まる
export const COUNT_FROM = 3;
export const COUNT_SECONDS = 0.8;
export const START_SECONDS = 0.7;

export const STEP = 1 / 60;
export const MAX_FRAME = 0.1;
