// The painter. One canvas, one calm frame: a dusk gradient and faint stars, the
// ring of wedges with their own pattern, a soft moon at the centre, and the dim
// that deepens as pieces settle. The breathing close paints a slow circle that
// swells and shrinks with the breath, and nothing ever flashes or jumps.
import { CFG } from './config.js';
import { dimLevel, progress, settledCount } from './world.js';

export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';

function hexA(hex, alpha) {
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Fixed star field so every frame (and every screenshot) agrees. */
const STARS = [];
for (let i = 0; i < 46; i += 1) {
  const s = Math.sin(i * 127.1) * 43758.5453;
  const frac = s - Math.floor(s);
  const s2 = Math.sin(i * 311.7) * 12543.1234;
  const frac2 = s2 - Math.floor(s2);
  STARS.push({ x: frac, y: frac2 * 0.55, r: 0.6 + frac2 * 1.1, tw: frac * Math.PI * 2 });
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = 1;
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
  }
  function centre() {
    const w = canvas.width, h = canvas.height;
    return { cx: w / 2, cy: h / 2 + 12, outer: Math.min(w, h) * 0.36, inner: Math.min(w, h) * 0.20 };
  }

  function drawWedge(cx, cy, inner, outer, a0, a1, piece, time) {
    ctx.beginPath();
    ctx.arc(cx, cy, outer, a0, a1);
    ctx.arc(cx, cy, inner, a1, a0, true);
    ctx.closePath();
    ctx.fillStyle = CFG.ring;
    ctx.fill();
    ctx.save();
    ctx.clip();
  // Moon Dial: a small crescent rests in each wedge.
  const am = (a0 + a1) / 2, rm = (inner + outer) / 2;
  const px = cx + Math.cos(am) * rm, py = cy + Math.sin(am) * rm;
  const mr = (outer - inner) * 0.26;
  ctx.beginPath();
  ctx.arc(px, py, mr, 0, Math.PI * 2);
  ctx.fillStyle = hexA(CFG.accent, 0.75);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px + mr * 0.45, py - mr * 0.2, mr * 0.85, 0, Math.PI * 2);
  ctx.fillStyle = hexA(CFG.ring, 1);
  ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, outer, a0, a1);
    ctx.arc(cx, cy, inner, a1, a0, true);
    ctx.closePath();
    ctx.strokeStyle = hexA(CFG.glow, piece.settled ? 0.9 : 0.28);
    ctx.lineWidth = piece.settled ? 2.4 : 1.2;
    ctx.stroke();
    if (piece.glow > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, outer, a0, a1);
      ctx.arc(cx, cy, inner, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = hexA(CFG.glow, piece.glow * 0.16);
      ctx.fill();
    }
  }

  function drawRing(state, time) {
    const { cx, cy, outer, inner } = centre();
    const n = state.pieces.length;
    const step = (Math.PI * 2) / n;
    for (let i = 0; i < n; i += 1) {
      const piece = state.pieces[i];
      drawWedge(cx, cy, inner, outer, piece.angle - step / 2 + 0.03, piece.angle + step / 2 - 0.03, piece, time);
    }
    // The pale home mark near the top: where every wedge belongs.
    ctx.beginPath();
    ctx.arc(cx, cy, outer + 12, -Math.PI / 2 - 0.05, -Math.PI / 2 + 0.05);
    ctx.strokeStyle = hexA(CFG.glow, 0.85);
    ctx.lineWidth = 3;
    ctx.stroke();
    // The moon at the centre.
    const moon = ctx.createRadialGradient(cx, cy, 2, cx, cy, inner * 0.92);
    moon.addColorStop(0, hexA(CFG.glow, 0.95));
    moon.addColorStop(0.7, hexA(CFG.accent, 0.5));
    moon.addColorStop(1, hexA(CFG.accent, 0.08));
    ctx.beginPath();
    ctx.arc(cx, cy, inner * 0.92, 0, Math.PI * 2);
    ctx.fillStyle = moon;
    ctx.fill();
    ctx.fillStyle = hexA(CFG.text, 0.9);
    ctx.font = '600 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Lullock', cx, cy - 4);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = hexA(CFG.text, 0.65);
    ctx.fillText('slow · soft · sleep', cx, cy + 16);
  }

  function drawHud(state) {
    const w = canvas.width, h = canvas.height;
    ctx.textAlign = 'left';
    ctx.fillStyle = CFG.text;
    ctx.font = '600 26px Georgia, serif';
    ctx.fillText(CFG.title, 28, 44);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = hexA(CFG.text, 0.72);
    ctx.fillText(CFG.subtitle, 28, 68);
    // Settled pieces as small dots (no numbers, no score).
    const n = state.pieces.length;
    for (let i = 0; i < n; i += 1) {
      ctx.beginPath();
      ctx.arc(w - 30 - (n - 1 - i) * 18, 40, 5, 0, Math.PI * 2);
      ctx.fillStyle = state.pieces[i].settled ? CFG.glow : hexA(CFG.text, 0.3);
      ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = hexA(CFG.text, 0.75);
    ctx.fillText(state.phase === 'breath' ? 'the puzzle is done — breathe slowly' : CFG.hint, w / 2, h - 22);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = hexA(CFG.text, 0.45);
    ctx.fillText('drag a piece · arrow keys turn · click the moon for sound', w / 2, h - 6);
  }

  function drawBreath(state) {
    const { cx, cy } = centre();
    const cycle = CFG.breathInSec + CFG.breathOutSec;
    const t = state.breathT;
    const inhale = t < CFG.breathInSec / cycle;
    const frac = inhale ? t / (CFG.breathInSec / cycle) : (t - CFG.breathInSec / cycle) / (CFG.breathOutSec / cycle);
    const eased = inhale ? frac * frac * (3 - 2 * frac) : 1 - frac * frac * (3 - 2 * frac);
    const r = 52 + eased * 62;
    const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, r + 46);
    halo.addColorStop(0, hexA(CFG.glow, 0.5));
    halo.addColorStop(1, hexA(CFG.glow, 0));
    ctx.beginPath();
    ctx.arc(cx, cy, r + 46, 0, Math.PI * 2);
    ctx.fillStyle = halo;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = hexA(CFG.accent, 0.28);
    ctx.fill();
    ctx.strokeStyle = hexA(CFG.glow, 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = CFG.text;
    ctx.font = '600 24px Georgia, serif';
    ctx.fillText(inhale ? 'breathe in…' : 'breathe out…', cx, cy - 6);
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = hexA(CFG.text, 0.7);
    ctx.fillText(CFG.breathLine, cx, cy + 18);
    ctx.font = '13px Georgia, serif';
    ctx.fillText('three slow breaths, then sleep', cx, cy + 118);
  }

  function draw(state, screen) {
    resize();
    const w = canvas.width, h = canvas.height;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, CFG.bgTop);
    g.addColorStop(1, CFG.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (const s of STARS) {
      const tw = 0.5 + 0.5 * Math.sin(state.time * 0.4 + s.tw);
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fillStyle = hexA(CFG.glow, 0.25 + 0.35 * tw * (1 - dimLevel(state)));
      ctx.fill();
    }
    drawRing(state, state.time);
    drawHud(state);
    // The dimming: it deepens with every settled piece, never in a jump.
    ctx.fillStyle = `rgba(2, 4, 10, ${dimLevel(state)})`;
    ctx.fillRect(0, 0, w, h);
    // The breathing close is painted over the dim, so its cue stays readable.
    if (screen === SCREEN_BREATH || state.phase === 'breath') drawBreath(state);
    if (screen === SCREEN_BREATH || state.phase === 'breath') {
      ctx.textAlign = 'center';
      ctx.fillStyle = CFG.text;
      ctx.font = '600 15px Georgia, serif';
      ctx.fillText('good night — the puzzle is done', w / 2, 96);
    }
  }

  return { draw, resize, centre };
}
