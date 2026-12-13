// Boot: canvas sizing, game loop, screenshot staging and test hooks.
import { VIEW_W, VIEW_H } from './config.js';
import { createGame, update, PHASE } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { seedFromQuery } from './random.js';
import { shotName, stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W; canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const seed = seedFromQuery(location.search);
const shot = shotName(location.search);
const live = shot ? stageShot(shot, seed) : createGame(seed);
let announced = '';
function restartInPlace() {
  const fresh = createGame(seed);
  for (const k of Object.keys(live)) delete live[k];
  Object.assign(live, fresh);
  window.__game = live;
}
attachInput(canvas, live, restartInPlace);
window.__game = live;
window.__restart = restartInPlace;
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) update(live, dt);
  draw(ctx, live);
  const phaseKey = live.phase + ':' + live.turn;
  if (phaseKey !== announced) {
    announced = phaseKey;
    const el = document.getElementById('status');
    if (el) el.textContent = 'Giliran ' + live.turn + ' ' + live.phase + '. ' + (live.log[0] || '');
    if (!live.muted && live.phase === PHASE.VICTORY) sfx.win();
    if (!live.muted && live.phase === PHASE.DEFEAT) sfx.lose();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
