// Pointer and keyboard input. Drag a wedge and it turns with you, slowly; the arrow
// keys turn the first piece still awake; clicking the centre disc toggles sound.
// Nothing here moves fast: every drag is damped to a gentle pace.
import { turnPiece } from './world.js';
import { playChime, startSound, toggleSound } from './sound.js';

export function createInput(canvas, state, getCentre) {
  let dragging = -1;
  let lastAngle = 0;

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    return Math.atan2(y, x);
  }

  function pickPiece(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    const r = Math.hypot(x, y);
    const centre = getCentre();
    if (r < centre.inner * 0.9) return -2;
    if (r < centre.inner || r > centre.outer) return -1;
    const a = Math.atan2(y, x);
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < state.pieces.length; i += 1) {
      const piece = state.pieces[i];
      if (piece.settled) continue;
      let d = a - piece.angle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d <= -Math.PI) d += Math.PI * 2;
      if (Math.abs(d) < bestD) {
        bestD = Math.abs(d);
        best = i;
      }
    }
    return bestD < Math.PI / state.pieces.length ? best : -1;
  }

  canvas.addEventListener('pointerdown', (event) => {
    startSound();
    const picked = pickPiece(event);
    if (picked === -2) {
      toggleSound();
      return;
    }
    dragging = picked;
    lastAngle = pointerAngle(event);
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (dragging < 0) return;
    const a = pointerAngle(event);
    let d = a - lastAngle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d <= -Math.PI) d += Math.PI * 2;
    lastAngle = a;
    if (turnPiece(state, dragging, d * 0.35) === 'settled') playChime();
  });

  const endDrag = () => {
    dragging = -1;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    startSound();
    const first = state.pieces.findIndex((p) => !p.settled);
    if (first < 0) return;
    const dir = event.key === 'ArrowRight' ? 1 : -1;
    if (turnPiece(state, first, dir * 0.02) === 'settled') playChime();
    event.preventDefault();
  });
}
