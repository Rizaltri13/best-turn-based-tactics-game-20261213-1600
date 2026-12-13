// Battle state machine: player phase, enemy phase, map flow, win and lose.
import { MAPS } from './maps.js';
import { makeUnit, resetUnitIds } from './units.js';
import { reachableTiles, pathTo, attackTargets, healTargets, forecast, resolveAttack, resolveHeal, aiChooseAction, bossSkillTargets, unitAt } from './tactics.js';
import { terrainAt } from './maps.js';
import { makeRng } from './random.js';

export const PHASE = { TITLE: 'title', PLAYER: 'player', ENEMY: 'enemy', MAPEND: 'mapend', VICTORY: 'victory', DEFEAT: 'defeat' };
export const MODE = { IDLE: 'idle', SELECTED: 'selected', MOVED: 'moved', CONFIRM: 'confirm' };

export function createGame(seed = 7) {
  const g = {
    seed, rng: makeRng(seed), mapIndex: 0, turn: 1, totalTurns: 0,
    phase: PHASE.TITLE, mode: MODE.IDLE, units: [], map: MAPS[0],
    selected: null, reach: null, movedFrom: null, pending: null,
    cursor: { x: 1, y: 3 }, log: [], floats: [], anim: null,
    enemyQueue: [], banner: '', bannerT: 0, bossTimer: 0, kills: 0,
    help: false, muted: false, time: 0, stars: 0, survivors: 0,
  };
  loadMap(g, 0, true);
  return g;
}
export function loadMap(g, index, fresh = false) {
  g.mapIndex = index; g.map = MAPS[index]; g.turn = 1; g.bossTimer = 0;
  const carried = fresh ? null : g.units.filter((u) => u.side === 'player' && u.alive);
  resetUnitIds();
  g.units = [];
  for (const [cls, x, y] of g.map.player) {
    const u = makeUnit(cls, x, y);
    if (carried) {
      const old = carried.find((o) => o.classId === cls);
      if (old) u.hp = Math.min(u.maxHp, old.hp + Math.ceil((old.maxHp - old.hp) / 2));
      else u.hp = Math.ceil(u.maxHp * 0.6);
    }
    g.units.push(u);
  }
  for (const [cls, x, y] of g.map.enemy) g.units.push(makeUnit(cls, x, y));
  g.selected = null; g.reach = null; g.pending = null; g.mode = MODE.IDLE;
  g.cursor = { x: g.map.player[0][1], y: g.map.player[0][2] };
  pushLog(g, g.map.name + ' — ' + g.map.goal + '.');
}
export function pushLog(g, text) {
  g.log.unshift(text);
  if (g.log.length > 7) g.log.length = 7;
}
export function startBattle(g) {
  g.phase = PHASE.PLAYER; g.banner = 'GILIRAN 1 — FASE PEMAIN'; g.bannerT = 1.6;
  pushLog(g, 'Fase pemain: pilih unit bercahaya, gerak, lalu serang.');
}
export function playerUnits(g) { return g.units.filter((u) => u.side === 'player'); }
export function enemyUnits(g) { return g.units.filter((u) => u.side === 'enemy'); }
export function selectUnit(g, unit) {
  g.selected = unit; g.mode = MODE.SELECTED; g.pending = null;
  g.reach = reachableTiles(g.map, g.units, unit);
  g.cursor = { x: unit.x, y: unit.y };
}
export function deselect(g) { g.selected = null; g.reach = null; g.pending = null; g.mode = MODE.IDLE; }
// Player clicks a board tile. Returns a short event string for audio/tests.
export function clickTile(g, x, y) {
  if (g.phase !== PHASE.PLAYER || g.anim) return 'ignored';
  g.cursor = { x, y };
  const clicked = unitAt(g.units, x, y);
  if (g.mode === MODE.IDLE) {
    if (clicked && clicked.side === 'player' && !clicked.acted) { selectUnit(g, clicked); return 'select'; }
    return 'none';
  }
  const u = g.selected;
  if (g.mode === MODE.SELECTED) {
    if (clicked && clicked.id === u.id) { enterAction(g); return 'action'; }
    const tile = g.reach.tiles.find((t) => t.x === x && t.y === y);
    if (tile) {
      const path = pathTo(g.reach, u, x, y);
      g.movedFrom = { x: u.x, y: u.y };
      startMoveAnim(g, u, path, () => enterAction(g));
      return 'move';
    }
    if (clicked && clicked.side === 'player' && !clicked.acted) { selectUnit(g, clicked); return 'select'; }
    return 'none';
  }
  if (g.mode === MODE.MOVED || g.mode === MODE.CONFIRM) {
    if (clicked && clicked.side === 'enemy' && attackTargets(g.map, g.units, u).includes(clicked)) {
      if (g.mode === MODE.CONFIRM && g.pending && g.pending.target.id === clicked.id) return confirmAction(g);
      g.pending = { kind: 'attack', target: clicked, forecast: forecast(g.map, u, clicked) };
      g.mode = MODE.CONFIRM; return 'forecast';
    }
    if (clicked && clicked.side === 'player' && healTargets(g.map, g.units, u).includes(clicked)) {
      if (g.mode === MODE.CONFIRM && g.pending && g.pending.target.id === clicked.id) return confirmAction(g);
      g.pending = { kind: 'heal', target: clicked, forecast: null };
      g.mode = MODE.CONFIRM; return 'forecast';
    }
    return 'none';
  }
  return 'none';
}
function enterAction(g) {
  g.mode = MODE.MOVED; g.reach = null;
  const u = g.selected;
  const targets = attackTargets(g.map, g.units, u);
  const heals = healTargets(g.map, g.units, u);
  if (targets.length) { g.pending = { kind: 'attack', target: targets[0], forecast: forecast(g.map, u, targets[0]) }; g.mode = MODE.CONFIRM; }
  else if (heals.length) { g.pending = { kind: 'heal', target: heals[0], forecast: null }; g.mode = MODE.CONFIRM; }
}
export function confirmAction(g) {
  const u = g.selected, p = g.pending;
  if (!u || !p) return 'none';
  let events;
  if (p.kind === 'attack') events = resolveAttack(g.map, g.units, u, p.target, g.rng);
  else events = [resolveHeal(u, p.target)];
  playEvents(g, events);
  finishUnit(g, u);
  return p.kind;
}
export function waitUnit(g) {
  if (!g.selected) return 'none';
  pushLog(g, g.selected.short + ' menunggu di ' + terrainName(g, g.selected) + '.');
  finishUnit(g, g.selected);
  return 'wait';
}
export function undoMove(g) {
  if (g.mode === MODE.MOVED || g.mode === MODE.CONFIRM) {
    if (g.movedFrom) { g.selected.x = g.movedFrom.x; g.selected.y = g.movedFrom.y; }
    selectUnit(g, g.selected);
    return 'undo';
  }
  deselect(g);
  return 'deselect';
}
function finishUnit(g, u) {
  u.acted = true; deselect(g); g.movedFrom = null;
  checkEnd(g);
}
export function terrainName(g, u) {
  const names = { '.': 'padang', F: 'hutan', H: 'bukit', W: 'sungai', B: 'jembatan', T: 'benteng' };
  return names[terrainAt(g.map, u.x, u.y)] || 'padang';
}
function playEvents(g, events) {
  for (const e of events) {
    if (e.type === 'hit') { addFloat(g, e.defender, '-' + e.dmg, '#ff7a6b'); pushLog(g, e.attacker.short + ' menghantam ' + e.defender.short + ' -' + e.dmg + ' HP' + (e.killed ? ' — GUGUR!' : '.')); g.anim = { kind: 'attack', t: 0, dur: 0.55, from: e.attacker, to: e.defender }; if (e.killed && e.defender.side === 'enemy') g.kills++; }
    else if (e.type === 'miss') { addFloat(g, e.defender, 'MISS', '#cfe3ff'); pushLog(g, e.attacker.short + ' meleset — ' + e.defender.short + ' ' + (e.why || 'menghindar') + '.'); g.anim = { kind: 'attack', t: 0, dur: 0.45, from: e.attacker, to: e.defender, miss: true }; }
    else if (e.type === 'counter') { addFloat(g, e.defender, '-' + e.dmg, '#ffb35e'); pushLog(g, e.attacker.short + ' membalas -' + e.dmg + ' HP' + (e.killed ? ' — GUGUR!' : '.')); }
    else if (e.type === 'counter-miss') pushLog(g, 'Balasan ' + e.attacker.short + ' meleset.');
    else if (e.type === 'splash') { addFloat(g, e.defender, '-' + e.dmg, '#c9a6ff'); pushLog(g, 'Percikan kabut mengenai ' + e.defender.short + ' -' + e.dmg + ' HP.'); }
    else if (e.type === 'heal') { addFloat(g, e.defender, '+' + (-e.dmg), '#7fe6a8'); pushLog(g, e.attacker.short + ' memulihkan ' + e.defender.short + ' +' + (-e.dmg) + ' HP.'); g.anim = { kind: 'heal', t: 0, dur: 0.6, from: e.attacker, to: e.defender }; }
  }
}
function addFloat(g, unit, text, color) {
  g.floats.push({ x: unit.x, y: unit.y, text, color, t: 0 });
}
function startMoveAnim(g, unit, path, done) {
  if (!path.length) { done && done(); return; }
  g.anim = { kind: 'move', t: 0, dur: path.length * 0.16, unit, path, done, from: { x: unit.x, y: unit.y } };
}
export function endPlayerPhase(g) {
  if (g.phase !== PHASE.PLAYER || g.anim) return 'ignored';
  deselect(g);
  g.phase = PHASE.ENEMY; g.banner = 'GILIRAN ' + g.turn + ' — FASE MUSUH'; g.bannerT = 1.4;
  g.enemyQueue = enemyUnits(g).filter((u) => u.alive);
  g.bossTimer++;
  pushLog(g, 'Pasukan bayang bergerak…');
  return 'enemy';
}
export function stepEnemy(g) {
  if (checkEnd(g)) return 'ended';
  const boss = g.units.find((u) => u.alive && u.boss);
  if (boss && g.bossTimer % 3 === 0 && g.bossTimer > 0 && !g._bossSkillDone) {
    g._bossSkillDone = true;
    const targets = bossSkillTargets(g.units, boss);
    if (targets.length) {
      g.anim = { kind: 'boss', t: 0, dur: 0.8, from: boss, to: targets[0] };
      for (const t of targets) {
        t.hp = Math.max(0, t.hp - 5);
        if (t.hp === 0) t.alive = false;
        addFloat(g, t, '-5', '#ff5e7a');
      }
      pushLog(g, boss.short + ' meledakkan Kabut Bayang: ' + targets.length + ' unit kena -5 HP!');
      if (checkEnd(g)) return 'ended';
      return 'boss';
    }
  }
  const unit = g.enemyQueue.shift();
  if (!unit) { beginPlayerTurn(g); return 'player'; }
  if (!unit.alive) return stepEnemy(g);
  const act = aiChooseAction(g.map, g.units, unit);
  const afterMove = () => {
    if (act.kind === 'attack' && act.target.alive) playEvents(g, resolveAttack(g.map, g.units, unit, act.target, g.rng));
    else if (act.kind === 'heal' && act.target.alive) playEvents(g, [resolveHeal(unit, act.target)]);
    else pushLog(g, unit.short + ' maju ke ' + terrainName(g, unit) + '.');
    checkEnd(g);
  };
  if (act.path && act.path.length) startMoveAnim(g, unit, act.path, afterMove);
  else afterMove();
  return act.kind;
}
function beginPlayerTurn(g) {
  g.turn++; g.totalTurns++; g._bossSkillDone = false;
  for (const u of playerUnits(g)) {
    u.acted = false;
    if (u.alive && terrainAt(g.map, u.x, u.y) === 'T') { u.hp = Math.min(u.maxHp, u.hp + 3); addFloat(g, u, '+3', '#7fe6a8'); }
  }
  g.phase = PHASE.PLAYER; g.banner = 'GILIRAN ' + g.turn + ' — FASE PEMAIN'; g.bannerT = 1.4;
  pushLog(g, 'Giliran ' + g.turn + ': lentera kembali di tanganmu.');
}
export function checkEnd(g) {
  if (g.phase === PHASE.VICTORY || g.phase === PHASE.DEFEAT) return true;
  const foesAlive = enemyUnits(g).some((u) => u.alive);
  const heroesAlive = playerUnits(g).some((u) => u.alive);
  if (!heroesAlive) { g.phase = PHASE.DEFEAT; g.banner = 'PASUKAN LENTERA GUGUR'; g.bannerT = 99; return true; }
  if (!foesAlive) {
    g.totalTurns++;
    if (g.mapIndex === 0) { g.phase = PHASE.MAPEND; g.banner = 'PETA 1 SELESAI!'; g.bannerT = 99; }
    else {
      g.phase = PHASE.VICTORY; g.survivors = playerUnits(g).filter((u) => u.alive).length;
      g.stars = g.survivors >= 4 && g.totalTurns <= 16 ? 3 : g.survivors >= 3 ? 2 : 1;
      g.banner = 'KEMENANGAN LENTERA!'; g.bannerT = 99;
    }
    return true;
  }
  return false;
}
export function advanceMap(g) {
  if (g.phase !== PHASE.MAPEND) return 'ignored';
  loadMap(g, 1);
  g.phase = PHASE.PLAYER; g.banner = 'PETA 2 — BENTENG BAYANG'; g.bannerT = 1.8;
  return 'map2';
}
export function update(g, dt) {
  g.time += dt;
  if (g.bannerT > 0 && g.bannerT < 90) g.bannerT -= dt;
  for (const f of g.floats) f.t += dt;
  g.floats = g.floats.filter((f) => f.t < 1.1);
  if (g.anim) {
    const a = g.anim; a.t += dt;
    if (a.kind === 'move') {
      const steps = a.path.length;
      const idx = Math.min(steps - 1, Math.floor((a.t / a.dur) * steps));
      const step = a.path[idx];
      a.unit.x = step.x; a.unit.y = step.y;
    }
    if (a.t >= a.dur) { const done = a.done; g.anim = null; if (done) done(); }
  } else if (g.phase === PHASE.ENEMY) {
    g._enemyDelay = (g._enemyDelay || 0) + dt;
    if (g._enemyDelay > 0.35) { g._enemyDelay = 0; stepEnemy(g); }
  }
}
export function turnOrderList(g) {
  const ready = playerUnits(g).filter((u) => u.alive && !u.acted).length;
  return { ready, total: playerUnits(g).filter((u) => u.alive).length, foes: enemyUnits(g).filter((u) => u.alive).length };
}
