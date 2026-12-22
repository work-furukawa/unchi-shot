import { SHORT_SIDE } from './config.js';

// 画面のCSSピクセルと論理座標の対応。論理座標の原点は画面中央（砲台の中心）。
export function makeView(cssW, cssH) {
  const scale = Math.min(cssW, cssH) / SHORT_SIDE;
  return { w: cssW / scale, h: cssH / scale, scale };
}

export function toWorld(view, cssX, cssY) {
  return { x: cssX / view.scale - view.w / 2, y: cssY / view.scale - view.h / 2 };
}
