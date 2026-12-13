// Mouse and keyboard input: tile picking, cursor, phase and menu keys.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS, clamp } from './config.js';
import { clickTile, endPlayerPhase, waitUnit, undoMove, confirmAction, advanceMap, startBattle, createGame, PHASE, MODE } from './world.js';
import { sfx, ensureAudio } from './audio.js';

export function canvasPos(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  const sx = (ev.clientX - r.left) * (canvas.width / r.width);
  const sy = (ev.clientY - r.top) * (canvas.height / r.height);
  return { x: sx, y: sy };
}
export function tileFromPx(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE), y = Math.floor((py - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}
function playFor(g, ev) {
  if (g.muted) return;
  if (ev === 'select' || ev === 'forecast') sfx.select();
  else if (ev === 'move') sfx.move();
  else if (ev === 'attack') sfx.attack();
  else if (ev === 'heal') sfx.heal();
  else if (ev === 'enemy') sfx.end();
}
export function attachInput(canvas, g, onRestart) {
  canvas.addEventListener('pointerdown', (ev) => {
    ensureAudio();
    const p = canvasPos(canvas, ev);
    if (g.phase === PHASE.TITLE) { startBattle(g); return; }
    if (g.phase === PHASE.MAPEND) { advanceMap(g); return; }
    for (const b of g._buttons || []) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= 640 && p.y <= 676) {
        if (b.id === 'end') playFor(g, endPlayerPhase(g));
        else if (b.id === 'wait') playFor(g, waitUnit(g));
        else if (b.id === 'help') g.help = !g.help;
        else if (b.id === 'restart') onRestart();
        return;
      }
    }
    const t = tileFromPx(p.x, p.y);
    if (t) playFor(g, clickTile(g, t.x, t.y));
  });
  canvas.addEventListener('pointermove', (ev) => {
    const p = canvasPos(canvas, ev);
    const t = tileFromPx(p.x, p.y);
    if (t && !g.anim) g.cursor = t;
  });
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    ensureAudio();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
    if (g.phase === PHASE.TITLE && (k === 'enter' || k === ' ')) { startBattle(g); return; }
    if (g.phase === PHASE.MAPEND && k === 'enter') { advanceMap(g); return; }
    if (k === 'h') { g.help = !g.help; return; }
    if (k === 'm') { g.muted = !g.muted; return; }
    if (k === 'r') { onRestart(); return; }
    if (k === 'escape') { if (g.help) g.help = false; else undoMove(g); return; }
    if (k === 'e') { playFor(g, endPlayerPhase(g)); return; }
    if (k === 't') { playFor(g, waitUnit(g)); return; }
    if (k === 'enter') {
      if (g.mode === MODE.CONFIRM) playFor(g, confirmAction(g));
      else playFor(g, clickTile(g, g.cursor.x, g.cursor.y));
      return;
    }
    const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
    if (dirs[k]) {
      g.cursor = { x: clamp(g.cursor.x + dirs[k][0], 0, COLS - 1), y: clamp(g.cursor.y + dirs[k][1], 0, ROWS - 1) };
    }
  });
}
export function freshGame(seed) { return createGame(seed); }
