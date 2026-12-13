// Staged screenshot states (?shot=cover|enemy|attack|victory&seed=7).
import { createGame, startBattle, selectUnit, endPlayerPhase, loadMap, PHASE, MODE } from './world.js';
import { forecast } from './tactics.js';

export function shotName(qs) {
  const m = /[?&]shot=([a-z]+)/.exec(qs || '');
  return m ? m[1] : null;
}
function byClass(g, cls) { return g.units.find((u) => u.classId === cls); }
export function stageShot(name, seed) {
  const g = createGame(seed);
  startBattle(g);
  if (name === 'cover') {
    // Lant holds the bridge, selected: blue movement tiles, red attack
    // outline on the grum, and the forecast panel all visible at once.
    const lant = byClass(g, 'lant'); lant.x = 4; lant.y = 3;
    const grum = g.units.filter((u) => u.classId === 'grum')[0];
    grum.x = 5; grum.y = 3; grum.hp = 12;
    byClass(g, 'sinta').x = 3; byClass(g, 'sinta').y = 2;
    byClass(g, 'raka').x = 2; byClass(g, 'raka').y = 5;
    selectUnit(g, lant);
    g.cursor = { x: grum.x, y: grum.y };
    g.bannerT = 0;
    g.log.unshift('LANT di jembatan: tile biru gerak, GRUM dalam jangkauan serang.');
    return g;
  }
  if (name === 'enemy') {
    byClass(g, 'sinta').x = 3; byClass(g, 'sinta').y = 2;
    byClass(g, 'raka').x = 4; byClass(g, 'raka').y = 3; byClass(g, 'raka').acted = true;
    byClass(g, 'lant').acted = true;
    const grum = g.units.filter((u) => u.classId === 'grum')[0];
    grum.x = 5; grum.y = 3;
    endPlayerPhase(g);
    const sora = byClass(g, 'sora'); sora.x = 6; sora.y = 2;
    g.anim = { kind: 'attack', t: 0.28, dur: 0.55, from: sora, to: byClass(g, 'sinta') };
    g.floats.push({ x: 3, y: 2, text: '-6', color: '#ff7a6b', t: 0.25 });
    g.cursor = { x: 5, y: 3 };
    return g;
  }
  if (name === 'attack') {
    // Lant strikes the grum on the bridge: tracer, damage number, the
    // counterattack number, and Wulan's heal number on Raka.
    const lant = byClass(g, 'lant'); lant.x = 5; lant.y = 3; lant.hp = 24;
    const grum = g.units.filter((u) => u.classId === 'grum')[0];
    grum.x = 6; grum.y = 3; grum.hp = 9;
    const raka = byClass(g, 'raka'); raka.x = 3; raka.y = 4; raka.hp = 13;
    byClass(g, 'wulan').x = 3; byClass(g, 'wulan').y = 5;
    byClass(g, 'kabut').x = 2; byClass(g, 'kabut').y = 4;
    selectUnit(g, lant);
    g.mode = MODE.CONFIRM;
    g.pending = { kind: 'attack', target: grum, forecast: forecast(g.map, lant, grum) };
    g.anim = { kind: 'attack', t: 0.3, dur: 0.55, from: lant, to: grum };
    g.floats.push({ x: 6, y: 3, text: '-8', color: '#ff7a6b', t: 0.2 });
    g.floats.push({ x: 5, y: 3, text: '-3', color: '#ffb35e', t: 0.4 });
    g.floats.push({ x: 3, y: 4, text: '+8', color: '#7fe6a8', t: 0.3 });
    g.cursor = { x: 6, y: 3 };
    g.bannerT = 0;
    g.log.unshift('LANT menghantam GRUM -8 HP; balasan -3. WULAN memulihkan RAKA +8.');
    return g;
  }
  if (name === 'victory') {
    loadMap(g, 1);
    g.phase = PHASE.PLAYER;
    for (const u of g.units) if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
    byClass(g, 'raka').hp = 14; byClass(g, 'lant').hp = 20;
    g.kills = 14; g.totalTurns = 13; g.survivors = 5; g.stars = 3;
    g.phase = PHASE.VICTORY; g.banner = 'KEMENANGAN LENTERA!'; g.bannerT = 0;
    g.log.unshift('RAJA gugur — Benteng Bayang kembali bercahaya!');
    return g;
  }
  return g;
}
