// Core tactics rules: movement BFS with terrain cost, attack ranges,
// damage forecasts with cover and counterattacks, healing, and enemy AI.
import { TERRAIN, inBoard, manhattan, tileKey, clamp } from './config.js';
import { terrainAt } from './maps.js';

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}
export function maxRangeAt(map, unit, x = unit.x, y = unit.y) {
  // Hills extend a ranged weapon's reach by 1.
  const bonus = terrainAt(map, x, y) === 'H' && unit.maxR > 1 ? 1 : 0;
  return unit.maxR + bonus;
}
export function inRange(map, attacker, defender, ax = attacker.x, ay = attacker.y) {
  const d = Math.abs(ax - defender.x) + Math.abs(ay - defender.y);
  return d >= attacker.minR && d <= maxRangeAt(map, attacker, ax, ay);
}
// Dijkstra over terrain costs; occupied tiles block, enemies cannot be passed.
export function reachableTiles(map, units, unit) {
  const start = tileKey(unit.x, unit.y);
  const dist = new Map([[start, 0]]);
  const prev = new Map();
  const queue = [{ x: unit.x, y: unit.y, c: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift();
    if (cur.c > dist.get(tileKey(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny)) continue;
      const occ = unitAt(units, nx, ny);
      if (occ && occ.id !== unit.id) continue;
      const cost = TERRAIN[terrainAt(map, nx, ny)].cost;
      if (cost > 50) continue;
      const nc = cur.c + cost;
      if (nc > unit.move) continue;
      const k = tileKey(nx, ny);
      if (nc < (dist.get(k) ?? Infinity)) {
        dist.set(k, nc); prev.set(k, tileKey(cur.x, cur.y));
        queue.push({ x: nx, y: ny, c: nc });
      }
    }
  }
  const tiles = [];
  for (const [k, c] of dist) {
    const [x, y] = k.split(',').map(Number);
    tiles.push({ x, y, cost: c });
  }
  return { tiles, dist, prev };
}
export function pathTo(reach, unit, tx, ty) {
  const path = [];
  let k = tileKey(tx, ty);
  const start = tileKey(unit.x, unit.y);
  while (k && k !== start) {
    const [x, y] = k.split(',').map(Number);
    path.unshift({ x, y });
    k = reach.prev.get(k);
  }
  return path;
}
export function attackTargets(map, units, unit, ax = unit.x, ay = unit.y) {
  return units.filter((u) => u.alive && u.side !== unit.side && inRange(map, unit, u, ax, ay));
}
export function healTargets(map, units, unit, ax = unit.x, ay = unit.y) {
  if (!unit.heal) return [];
  return units.filter((u) => {
    if (!u.alive || u.side !== unit.side || u.id === unit.id || u.hp >= u.maxHp) return false;
    const d = Math.abs(ax - u.x) + Math.abs(ay - u.y);
    return d >= 1 && d <= 2;
  });
}
export function forecast(map, attacker, defender, ax = attacker.x, ay = attacker.y) {
  const aTerr = TERRAIN[terrainAt(map, ax, ay)];
  const dTerr = TERRAIN[terrainAt(map, defender.x, defender.y)];
  const dmg = Math.max(1, attacker.atk + aTerr.atk - (defender.def + dTerr.def));
  const hit = clamp(attacker.hit + aTerr.hitMod + dTerr.hitMod, 5, 100);
  let counter = null;
  if (inRange(map, defender, attacker, defender.x, defender.y)) {
    const cTerr = TERRAIN[terrainAt(map, defender.x, defender.y)];
    const aDef = TERRAIN[terrainAt(map, ax, ay)];
    counter = {
      dmg: Math.max(1, Math.ceil((defender.atk + cTerr.atk - (attacker.def + aDef.def)) / 2)),
      hit: clamp(defender.hit + cTerr.hitMod + aDef.hitMod, 5, 100),
    };
  }
  return { dmg, hit, counter, cover: dTerr.def > 0 ? terrainAt(map, defender.x, defender.y) : null, kills: dmg >= defender.hp };
}
// Resolve one attack (and counterattack) with the seeded rng. Returns events.
export function resolveAttack(map, units, attacker, defender, rng) {
  const events = [];
  const f = forecast(map, attacker, defender);
  const hit = rng.chance(f.hit);
  let dealt = 0;
  if (hit) {
    dealt = Math.max(1, f.dmg + rng.int(-1, 1));
    defender.hp = Math.max(0, defender.hp - dealt);
    if (defender.hp === 0) defender.alive = false;
    events.push({ type: 'hit', attacker, defender, dmg: dealt, killed: !defender.alive });
    if (attacker.splash && defender.alive !== undefined) {
      for (const u of units) {
        if (u.alive && u.side === defender.side && u.id !== defender.id && manhattan(u, defender) === 1) {
          const sd = Math.max(1, Math.round(dealt * attacker.splash));
          u.hp = Math.max(0, u.hp - sd);
          if (u.hp === 0) u.alive = false;
          events.push({ type: 'splash', attacker, defender: u, dmg: sd, killed: !u.alive });
        }
      }
    }
  } else {
    events.push({ type: 'miss', attacker, defender, dmg: 0, killed: false, why: f.cover ? 'berlindung di ' + TERRAIN[f.cover].name : 'menghindar' });
  }
  if (defender.alive && f.counter) {
    const chit = rng.chance(f.counter.hit);
    if (chit) {
      const cd = Math.max(1, f.counter.dmg + rng.int(-1, 1));
      attacker.hp = Math.max(0, attacker.hp - cd);
      if (attacker.hp === 0) attacker.alive = false;
      events.push({ type: 'counter', attacker: defender, defender: attacker, dmg: cd, killed: !attacker.alive });
    } else {
      events.push({ type: 'counter-miss', attacker: defender, defender: attacker, dmg: 0, killed: false });
    }
  }
  return events;
}
export function resolveHeal(healer, target) {
  const amount = Math.min(healer.heal, target.maxHp - target.hp);
  target.hp += amount;
  return { type: 'heal', attacker: healer, defender: target, dmg: -amount, killed: false };
}
// Enemy AI: score every (destination, action) pair; kills and safe cover win.
export function aiChooseAction(map, units, unit) {
  const reach = reachableTiles(map, units, unit);
  let best = null;
  const consider = (score, act) => { if (!best || score > best.score) best = { score, ...act }; };
  for (const t of reach.tiles) {
    const terr = TERRAIN[terrainAt(map, t.x, t.y)];
    const coverBonus = terr.def * 1.5;
    for (const target of attackTargets(map, units, unit, t.x, t.y)) {
      const f = forecast(map, unit, target, t.x, t.y);
      let score = f.dmg * (f.hit / 100) * 2 + coverBonus;
      if (f.kills) score += 30;
      if (target.heal) score += 6;
      if (f.counter) score -= f.counter.dmg * (f.counter.hit / 100);
      score += (target.maxHp - target.hp) * 0.15;
      consider(score, { kind: 'attack', dest: t, target });
    }
    for (const target of healTargets(map, units, unit, t.x, t.y)) {
      const missing = target.maxHp - target.hp;
      if (missing >= 4) consider(8 + missing * 0.8 + coverBonus, { kind: 'heal', dest: t, target });
    }
    // Advance toward the nearest living opponent when nothing is in reach.
    const foes = units.filter((u) => u.alive && u.side !== unit.side);
    if (foes.length) {
      const nearest = Math.min(...foes.map((u) => Math.abs(t.x - u.x) + Math.abs(t.y - u.y)));
      consider(coverBonus - nearest * 1.2 - t.cost * 0.05, { kind: 'move', dest: t, target: null });
    }
  }
  if (!best) return { kind: 'wait', dest: { x: unit.x, y: unit.y }, target: null, path: [] };
  best.path = pathTo(reach, unit, best.dest.x, best.dest.y);
  return best;
}
export function bossSkillTargets(units, boss) {
  return units.filter((u) => u.alive && u.side !== boss.side && manhattan(u, boss) <= 2);
}
