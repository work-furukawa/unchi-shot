// 押した瞬間に、指やクリックごとに1回 onTap を呼ぶ。押し続けても連射はしない。
export function attachInput(target, onTap) {
  const onDown = e => {
    if (e.button !== 0) return;
    e.preventDefault();
    onTap(e.clientX, e.clientY);
  };
  const onMenu = e => e.preventDefault();
  target.addEventListener('pointerdown', onDown);
  target.addEventListener('contextmenu', onMenu);
  return () => {
    target.removeEventListener('pointerdown', onDown);
    target.removeEventListener('contextmenu', onMenu);
  };
}
