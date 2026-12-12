// keyboard-mouse-input.js — mouse and keyboard for the keeper: click cards and
// enemies, hover to lift a card, 1–9 to play from the hand, E/Space to end the
// turn, M to mute, Esc to cancel targeting. Coordinates scale to the 1280×720 stage.

export function canvasPoint(event, canvas, viewW = 1280, viewH = 720) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * viewW,
    y: ((event.clientY - rect.top) / rect.height) * viewH,
  };
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (event) => {
    handlers.onMove(canvasPoint(event, canvas));
  });
  canvas.addEventListener('mousedown', (event) => {
    handlers.onClick(canvasPoint(event, canvas));
  });
  canvas.addEventListener('touchstart', (event) => {
    const touch = event.touches[0];
    if (touch) handlers.onClick(canvasPoint(touch, canvas));
    event.preventDefault();
  }, { passive: false });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '9') handlers.onCardKey(Number(key) - 1);
    else if (key === 'e' || key === ' ') { handlers.onEndTurn(); event.preventDefault(); }
    else if (key === 'm') handlers.onMute();
    else if (key === 'escape') handlers.onCancel();
    else if (key === 'enter') handlers.onConfirm();
  });
}

export function topmostButtonAt(buttons, point) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) return b;
  }
  return null;
}
