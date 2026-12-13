// Canvas rendering: lantern battlefield, unit silhouettes, range overlays,
// damage forecast, turn-order panel, battle log and end screens.
import { VIEW_W, VIEW_H, COLS, ROWS, TILE, BOARD_X, BOARD_Y, TERRAIN, COLORS, clamp } from './config.js';
import { terrainAt } from './maps.js';
import { attackTargets, healTargets, forecast } from './tactics.js';
import { PHASE, MODE, turnOrderList } from './world.js';

export function tileToPx(x, y) { return { px: BOARD_X + x * TILE, py: BOARD_Y + y * TILE }; }
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panel; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, s, x, y, size = 16, color = COLORS.ink, align = 'left', weight = '600') {
  ctx.fillStyle = color; ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function drawTerrain(ctx, g, x, y) {
  const t = terrainAt(g.map, x, y), def = TERRAIN[t];
  const { px, py } = tileToPx(x, y);
  ctx.fillStyle = (x + y) % 2 ? def.color : def.dark;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(10,20,30,0.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  const cx = px + TILE / 2, cy = py + TILE / 2;
  if (t === 'F') {
    ctx.fillStyle = '#2d5426';
    for (const [ox, oy] of [[-14, 6], [10, -8], [2, 12]]) {
      ctx.beginPath(); ctx.moveTo(cx + ox, cy + oy - 18); ctx.lineTo(cx + ox - 10, cy + oy + 8); ctx.lineTo(cx + ox + 10, cy + oy + 8); ctx.closePath(); ctx.fill();
    }
  } else if (t === 'H') {
    ctx.fillStyle = 'rgba(90,70,35,0.55)';
    ctx.beginPath(); ctx.moveTo(px + 10, py + 54); ctx.lineTo(cx, py + 16); ctx.lineTo(px + 62, py + 54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.moveTo(cx - 7, py + 27); ctx.lineTo(cx, py + 16); ctx.lineTo(cx + 7, py + 27); ctx.closePath(); ctx.fill();
  } else if (t === 'W') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(cx - 12 + i * 22, cy - 8 + i * 16, 9, 0.2, 2.6); ctx.stroke(); }
  } else if (t === 'B') {
    ctx.fillStyle = '#8d653e';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 4, py + 8 + i * 16, TILE - 8, 9);
  } else if (t === 'T') {
    ctx.fillStyle = '#c7ced6'; ctx.fillRect(px + 12, py + 20, 48, 36);
    ctx.fillStyle = '#8a94a0'; ctx.fillRect(px + 12, py + 12, 10, 12); ctx.fillRect(px + 31, py + 12, 10, 12); ctx.fillRect(px + 50, py + 12, 10, 12);
    ctx.fillStyle = '#5d6772'; ctx.fillRect(cx - 6, py + 38, 12, 18);
  }
}
function drawGlyph(ctx, glyph, cx, cy, s, color) {
  ctx.strokeStyle = '#1c2733'; ctx.fillStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (glyph === 'shield') { ctx.beginPath(); ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s * 0.8, cy - s * 0.5); ctx.lineTo(cx + s * 0.7, cy + s * 0.6); ctx.lineTo(cx, cy + s); ctx.lineTo(cx - s * 0.7, cy + s * 0.6); ctx.lineTo(cx - s * 0.8, cy - s * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (glyph === 'bow') { ctx.beginPath(); ctx.arc(cx - 2, cy, s, -1.2, 1.2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + s * 0.36, cy - s * 0.93); ctx.lineTo(cx + s * 0.36, cy + s * 0.93); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - s, cy); ctx.lineTo(cx + s, cy); ctx.stroke(); }
  else if (glyph === 'orb') { ctx.beginPath(); ctx.arc(cx, cy - 2, s * 0.62, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - s * 0.4, cy + s); ctx.lineTo(cx, cy + s * 0.4); ctx.lineTo(cx + s * 0.4, cy + s); ctx.stroke(); }
  else if (glyph === 'cross') { ctx.fillRect(cx - s * 0.28, cy - s, s * 0.56, s * 2); ctx.fillRect(cx - s, cy - s * 0.28, s * 2, s * 0.56); ctx.strokeRect(cx - s * 0.28, cy - s, s * 0.56, s * 2); }
  else if (glyph === 'horse') { ctx.beginPath(); ctx.moveTo(cx - s, cy + s * 0.4); ctx.lineTo(cx - s * 0.2, cy - s * 0.5); ctx.lineTo(cx + s * 0.4, cy - s); ctx.lineTo(cx + s, cy - s * 0.4); ctx.lineTo(cx + s * 0.5, cy + s * 0.3); ctx.lineTo(cx + s * 0.7, cy + s); ctx.moveTo(cx - s * 0.5, cy + s * 0.3); ctx.lineTo(cx - s * 0.7, cy + s); ctx.stroke(); }
  else if (glyph === 'sword') { ctx.beginPath(); ctx.moveTo(cx - s * 0.7, cy + s * 0.7); ctx.lineTo(cx + s * 0.7, cy - s * 0.7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - s * 0.3, cy + s * 0.1); ctx.lineTo(cx + s * 0.1, cy + s * 0.5); ctx.stroke(); }
  else if (glyph === 'crown') { ctx.beginPath(); ctx.moveTo(cx - s, cy + s * 0.6); ctx.lineTo(cx - s, cy - s * 0.5); ctx.lineTo(cx - s * 0.35, cy); ctx.lineTo(cx, cy - s); ctx.lineTo(cx + s * 0.35, cy); ctx.lineTo(cx + s, cy - s * 0.5); ctx.lineTo(cx + s, cy + s * 0.6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
}
function drawUnit(ctx, g, u) {
  if (!u.alive) return;
  const { px, py } = tileToPx(u.x, u.y);
  const cx = px + TILE / 2, cy = py + TILE / 2 - 2;
  let shakeX = 0;
  if (g.anim && g.anim.kind === 'attack' && g.anim.to && g.anim.to.id === u.id) shakeX = Math.sin(g.anim.t * 40) * 4 * (1 - g.anim.t / g.anim.dur);
  ctx.save(); ctx.translate(shakeX, 0);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(cx, py + 60, 22, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = u.side === 'player' ? '#2f5f8f' : '#7a2f33';
  ctx.strokeStyle = u.acted ? '#5a6672' : (u.side === 'player' ? '#ffd76a' : '#ffb0a6');
  ctx.lineWidth = g.selected && g.selected.id === u.id ? 4 : 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, 24, 0, 7); ctx.fill(); ctx.stroke();
  if (u.acted) { ctx.fillStyle = 'rgba(20,26,34,0.45)'; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, 7); ctx.fill(); }
  drawGlyph(ctx, u.glyph, cx, cy, 13, u.color);
  // Lantern dot for player units, ember for enemies.
  ctx.fillStyle = u.side === 'player' ? '#ffe9a3' : '#ff9d7a';
  ctx.beginPath(); ctx.arc(cx + 17, cy - 16, 4, 0, 7); ctx.fill();
  ctx.restore();
  // HP bar + number, always visible.
  ctx.fillStyle = '#101820'; ctx.fillRect(px + 8, py + 57, 56, 9);
  ctx.fillStyle = u.hp / u.maxHp > 0.35 ? '#6fe08a' : '#ff6b5e';
  ctx.fillRect(px + 9, py + 58, 54 * clamp(u.hp / u.maxHp, 0, 1), 7);
  text(ctx, String(u.hp), cx, py + 61, 10, '#0d141c', 'center', '800');
  ctx.fillStyle = 'rgba(10,18,28,0.72)';
  const nw = ctx.measureText(u.short).width + 12;
  rr(ctx, cx - nw / 2, py + 2, nw, 15, 4); ctx.fill();
  text(ctx, u.short, cx, py + 10, 10, '#ffffff', 'center', '800');
}
function drawOverlays(ctx, g) {
  if (g.mode === MODE.SELECTED && g.reach) {
    for (const t of g.reach.tiles) {
      const { px, py } = tileToPx(t.x, t.y);
      ctx.fillStyle = COLORS.move; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(160,210,255,0.9)'; ctx.lineWidth = 1.5; ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
    }
    // Attack reach from every reachable tile edge is hinted on current targets.
    for (const e of attackTargets(g.map, g.units, g.selected)) {
      const { px, py } = tileToPx(e.x, e.y);
      ctx.strokeStyle = '#ff5a50'; ctx.lineWidth = 3; ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  }
  if ((g.mode === MODE.MOVED || g.mode === MODE.CONFIRM) && g.selected) {
    for (const e of attackTargets(g.map, g.units, g.selected)) {
      const { px, py } = tileToPx(e.x, e.y);
      ctx.fillStyle = COLORS.attack; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = '#ff8a80'; ctx.lineWidth = 2.5; ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
    for (const e of healTargets(g.map, g.units, g.selected)) {
      const { px, py } = tileToPx(e.x, e.y);
      ctx.fillStyle = COLORS.heal; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    }
  }
  const { px, py } = tileToPx(g.cursor.x, g.cursor.y);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
  const L = 14;
  for (const [cx, cy, dx, dy] of [[px, py, 1, 1], [px + TILE, py, -1, 1], [px, py + TILE, 1, -1], [px + TILE, py + TILE, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(cx + dx * 2, cy + dy * L); ctx.lineTo(cx + dx * 2, cy + dy * 2); ctx.lineTo(cx + dx * L, cy + dy * 2); ctx.stroke();
  }
}
function drawAnim(ctx, g) {
  const a = g.anim; if (!a) return;
  if (a.kind === 'attack' || a.kind === 'boss') {
    const f = tileToPx(a.from.x, a.from.y), t = tileToPx(a.to.x, a.to.y);
    const p = clamp(a.t / a.dur, 0, 1);
    ctx.strokeStyle = a.miss ? 'rgba(200,220,255,0.8)' : 'rgba(255,210,90,0.95)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(f.px + 36, f.py + 34);
    ctx.lineTo(f.px + 36 + (t.px - f.px) * p, f.py + 34 + (t.py - f.py) * p); ctx.stroke();
    ctx.fillStyle = a.miss ? '#cfe3ff' : '#ffe27a';
    ctx.beginPath(); ctx.arc(f.px + 36 + (t.px - f.px) * p, f.py + 34 + (t.py - f.py) * p, 7, 0, 7); ctx.fill();
    if (a.kind === 'boss') { ctx.strokeStyle = 'rgba(255,94,122,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.px + 36, f.py + 36, 40 + p * 130, 0, 7); ctx.stroke(); }
  }
  if (a.kind === 'heal') {
    const t = tileToPx(a.to.x, a.to.y);
    ctx.strokeStyle = 'rgba(127,230,168,0.9)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(t.px + 36, t.py + 36, 10 + i * 9 + a.t * 14, 0, 7); ctx.stroke(); }
  }
}
function drawHud(ctx, g) {
  ctx.fillStyle = '#101a26'; ctx.fillRect(0, 0, VIEW_W, 92);
  ctx.strokeStyle = COLORS.panelEdge; ctx.beginPath(); ctx.moveTo(0, 92); ctx.lineTo(VIEW_W, 92); ctx.stroke();
  text(ctx, 'PASUKAN LENTERA', 28, 26, 25, COLORS.gold, 'left', '800');
  text(ctx, g.map.name + '  ·  ' + g.map.goal, 28, 56, 15, COLORS.dim);
  const phaseText = g.phase === PHASE.ENEMY ? 'FASE MUSUH' : g.phase === PHASE.PLAYER ? 'FASE PEMAIN' : g.phase === PHASE.VICTORY ? 'MENANG' : g.phase === PHASE.DEFEAT ? 'KALAH' : g.phase === PHASE.MAPEND ? 'PETA SELESAI' : 'SIAP';
  panel(ctx, 560, 12, 300, 68);
  text(ctx, 'GILIRAN ' + g.turn + ' — ' + phaseText, 710, 36, 21, g.phase === PHASE.ENEMY ? '#ff9d8a' : '#ffe9a3', 'center', '800');
  const o = turnOrderList(g);
  text(ctx, 'Unit siap ' + o.ready + '/' + o.total + '   ·   Musuh tersisa ' + o.foes, 710, 62, 14, COLORS.dim, 'center');
  panel(ctx, 884, 12, 368, 68);
  text(ctx, 'URUTAN: PEMAIN → MUSUH → GILIRAN BARU', 1068, 30, 13, COLORS.ink, 'center', '700');
  text(ctx, 'Klik unit → gerak biru → serang merah · E fase musuh', 1068, 55, 12.5, COLORS.dim, 'center');
}
function drawSidePanel(ctx, g) {
  const x = 776, w = 476;
  panel(ctx, x, 108, w, 520);
  let y = 128;
  text(ctx, 'PANEL TAKTIK', x + 18, y, 17, COLORS.gold, 'left', '800'); y += 26;
  const u = g.selected || g.units.find((v) => v.alive && v.x === g.cursor.x && v.y === g.cursor.y);
  if (u) {
    text(ctx, u.name + (u.boss ? ' ★ BOSS' : ''), x + 18, y, 19, u.side === 'player' ? '#ffe9a3' : '#ffb0a6', 'left', '800'); y += 23;
    text(ctx, 'HP ' + u.hp + '/' + u.maxHp + '   ATK ' + u.atk + '   DEF ' + u.def + '   GERAK ' + u.move + '   JARAK ' + u.minR + '-' + u.maxR + '   AKURASI ' + u.hit + '%', x + 18, y, 14.5, COLORS.ink); y += 20;
    text(ctx, u.desc, x + 18, y, 13, COLORS.dim); y += 19;
    const terr = TERRAIN[terrainAt(g.map, u.x, u.y)];
    text(ctx, 'Medan: ' + terr.name + ' (DEF +' + terr.def + ', ATK +' + terr.atk + ', biaya gerak ' + (terr.cost > 50 ? '—' : terr.cost) + ')', x + 18, y, 13, COLORS.dim); y += 24;
  } else { text(ctx, 'Arahkan kursor ke unit untuk detail.', x + 18, y, 15, COLORS.dim); y += 36; }
  // Forecast box (also previewed while a unit is selected with a target in range)
  const previewTarget = g.mode === MODE.SELECTED && g.selected ? attackTargets(g.map, g.units, g.selected)[0] : null;
  if (previewTarget) {
    const f = forecast(g.map, g.selected, previewTarget);
    ctx.fillStyle = '#33241f'; rr(ctx, x + 14, y, w - 28, 96, 8); ctx.fill();
    ctx.strokeStyle = '#e07856'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'PRATINJAU SERANGAN → ' + previewTarget.name, x + 28, y + 19, 15.5, '#ffb59e', 'left', '800');
    text(ctx, 'Damage ' + f.dmg + '  ·  Kena ' + f.hit + '%' + (f.kills ? '  ·  MEMATIKAN!' : '') + (f.cover ? '  ·  target berlindung (' + TERRAIN[f.cover].name + ')' : ''), x + 28, y + 43, 14.5, COLORS.ink);
    text(ctx, f.counter ? 'Balasan musuh: ' + f.counter.dmg + ' damage, kena ' + f.counter.hit + '%' : 'Tanpa balasan (di luar jarak musuh)', x + 28, y + 64, 13.5, COLORS.dim);
    text(ctx, 'Tile biru = gerak · klik unit lagi = serang dari sini', x + 28, y + 83, 13, '#ffe9a3', 'left', '700');
    y += 108;
  } else if (g.mode === MODE.CONFIRM && g.pending) {
    const p = g.pending;
    ctx.fillStyle = '#33241f'; rr(ctx, x + 14, y, w - 28, 104, 8); ctx.fill();
    ctx.strokeStyle = '#e07856'; ctx.lineWidth = 2; ctx.stroke();
    if (p.kind === 'attack') {
      const f = p.forecast;
      text(ctx, 'PRATINJAU SERANGAN → ' + p.target.name, x + 28, y + 20, 16, '#ffb59e', 'left', '800');
      text(ctx, 'Damage ' + f.dmg + '  ·  Kena ' + f.hit + '%' + (f.kills ? '  ·  MEMATIKAN!' : '') + (f.cover ? '  ·  target berlindung (' + TERRAIN[f.cover].name + ')' : ''), x + 28, y + 46, 15, COLORS.ink);
      text(ctx, f.counter ? 'Balasan musuh: ' + f.counter.dmg + ' damage, kena ' + f.counter.hit + '%' : 'Tanpa balasan (di luar jarak musuh)', x + 28, y + 70, 14, COLORS.dim);
      text(ctx, 'Klik target / Enter = SERANG · Esc = batal gerak', x + 28, y + 90, 13.5, '#ffe9a3', 'left', '700');
    } else {
      text(ctx, 'PRATINJAU PENYEMBUHAN → ' + p.target.name, x + 28, y + 20, 16, '#a8f0c0', 'left', '800');
      text(ctx, 'Pulih +' + Math.min(g.selected.heal, p.target.maxHp - p.target.hp) + ' HP (maks ' + p.target.maxHp + ')', x + 28, y + 48, 15, COLORS.ink);
      text(ctx, 'Klik target / Enter = SEMBUHKAN · Esc = batal', x + 28, y + 76, 13.5, '#ffe9a3', 'left', '700');
    }
    y += 118;
  } else if (g.mode === MODE.SELECTED) {
    text(ctx, 'Tile biru = jangkauan gerak (biaya medan). Klik tile untuk gerak, klik unit lagi untuk aksi di tempat.', x + 18, y + 8, 13.5, '#a9d4ff'); y += 44;
  } else if (g.mode === MODE.MOVED) {
    text(ctx, 'Pilih target merah/hijau, atau TUNGGU. Esc membatalkan gerak.', x + 18, y + 8, 13.5, '#a9d4ff'); y += 44;
  } else y += 8;
  // Turn order / roster
  text(ctx, 'DAFTAR UNIT — URUTAN FASE', x + 18, y, 14.5, COLORS.gold, 'left', '800'); y += 19;
  for (const v of g.units) {
    if (!v.alive) { text(ctx, '✕ ' + v.short + ' gugur', x + 18, y, 12, '#77879a'); y += 15; continue; }
    const mark = v.side === 'player' ? (v.acted ? '✓ selesai' : '● siap') : '○ musuh';
    text(ctx, mark + '  ' + v.short + '  HP ' + v.hp + '/' + v.maxHp + '  gerak ' + v.move + ' jarak ' + v.minR + '-' + v.maxR, x + 18, y, 12.5, v.side === 'player' ? COLORS.ink : '#f0b3ab');
    y += 15;
  }
  y += 4;
  text(ctx, 'CATATAN PERTEMPURAN', x + 18, y, 14.5, COLORS.gold, 'left', '800'); y += 19;
  for (const line of g.log.slice(0, 3)) { if (y > 614) break; text(ctx, '• ' + line, x + 18, y, 12, COLORS.dim); y += 16; }
}
function drawButtons(ctx, g) {
  const y = 640;
  const btns = [
    { id: 'end', label: 'AKHIRI FASE (E)', x: 776, w: 152, on: g.phase === PHASE.PLAYER },
    { id: 'wait', label: 'TUNGGU', x: 938, w: 100, on: !!g.selected },
    { id: 'help', label: 'BANTUAN (H)', x: 1048, w: 112, on: true },
    { id: 'restart', label: 'ULANG R', x: 1170, w: 82, on: true },
  ];
  for (const b of btns) {
    ctx.fillStyle = b.on ? '#35506e' : '#263443'; rr(ctx, b.x, y, b.w, 36, 8); ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, y + 18, 13, b.on ? COLORS.ink : COLORS.dim, 'center', '700');
  }
  return btns;
}
function drawLegend(ctx) {
  const items = [['F', 'Hutan DEF+2'], ['H', 'Bukit ATK+2'], ['W', 'Sungai ✕'], ['B', 'Jembatan'], ['T', 'Benteng DEF+3 pulih'], ['.', 'Padang']];
  let x = 28;
  text(ctx, 'MEDAN:', x, 700, 13, COLORS.gold, 'left', '800'); x += 62;
  for (const [k, label] of items) {
    ctx.fillStyle = TERRAIN[k].color; ctx.fillRect(x, 691, 18, 18);
    ctx.strokeStyle = '#101820'; ctx.strokeRect(x, 691, 18, 18);
    text(ctx, label, x + 24, 700, 13, COLORS.dim); x += 24 + ctx.measureText(label).width + 18;
  }
}
function drawBanner(ctx, g) {
  if (g.bannerT <= 0) return;
  ctx.fillStyle = 'rgba(12,18,28,0.78)'; rr(ctx, 150, 118, 480, 52, 12); ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, g.banner, 390, 144, 23, '#ffe9a3', 'center', '800');
}
function drawEndPanel(ctx, g) {
  if (![PHASE.MAPEND, PHASE.VICTORY, PHASE.DEFEAT].includes(g.phase)) return;
  ctx.fillStyle = 'rgba(8,12,20,0.62)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 330, 180, 620, 340);
  if (g.phase === PHASE.MAPEND) {
    text(ctx, 'PETA 1 SELESAI!', 640, 240, 34, COLORS.gold, 'center', '800');
    text(ctx, 'Kapten Gelap tumbang. Pasukan memulihkan separuh luka', 640, 290, 17, COLORS.ink, 'center');
    text(ctx, 'dan menyeberang menuju Benteng Bayang.', 640, 316, 17, COLORS.ink, 'center');
    text(ctx, 'Unit gugur kembali dengan 60% HP. Tekan ENTER untuk Peta 2.', 640, 360, 16, COLORS.dim, 'center');
  } else if (g.phase === PHASE.VICTORY) {
    text(ctx, 'KEMENANGAN LENTERA!', 640, 232, 36, COLORS.gold, 'center', '800');
    const stars = '★'.repeat(g.stars) + '☆'.repeat(3 - g.stars);
    text(ctx, stars, 640, 282, 44, '#ffd76a', 'center', '800');
    text(ctx, 'Raja Bayang kalah — benteng kembali bercahaya.', 640, 330, 17, COLORS.ink, 'center');
    text(ctx, 'Total giliran ' + g.totalTurns + ' · Unit selamat ' + g.survivors + '/5 · Musuh dikalahkan ' + g.kills, 640, 364, 16, COLORS.dim, 'center');
    text(ctx, 'Bintang: 3 bila ≥4 selamat & ≤16 giliran · 2 bila ≥3 selamat · R main lagi', 640, 398, 14, COLORS.dim, 'center');
  } else {
    text(ctx, 'PASUKAN LENTERA GUGUR', 640, 240, 32, '#ff9d8a', 'center', '800');
    text(ctx, 'Semua unit pemain gugur di giliran ' + g.turn + '.', 640, 292, 17, COLORS.ink, 'center');
    text(ctx, 'Coba lagi: pakai hutan/benteng, jaga Tabib, rebut jembatan.', 640, 324, 16, COLORS.dim, 'center');
    text(ctx, 'Tekan R untuk mengulang dari Peta 1.', 640, 368, 16, '#ffe9a3', 'center');
  }
}
function drawTitle(ctx, g) {
  if (g.phase !== PHASE.TITLE) return;
  ctx.fillStyle = 'rgba(8,12,20,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 300, 170, 680, 360);
  text(ctx, 'PASUKAN LENTERA', 640, 228, 40, COLORS.gold, 'center', '800');
  text(ctx, 'Taktik bergiliran: gerakkan 5 unit lentera, rebut jembatan,', 640, 278, 17, COLORS.ink, 'center');
  text(ctx, 'kalahkan Kapten Gelap lalu Raja Bayang di 2 peta.', 640, 302, 17, COLORS.ink, 'center');
  text(ctx, 'Klik unit → tile biru = gerak · tile merah = serang (ada pratinjau damage)', 640, 344, 15, COLORS.dim, 'center');
  text(ctx, 'Hutan & benteng melindungi · bukit menambah serangan · sungai hanya via jembatan', 640, 370, 15, COLORS.dim, 'center');
  text(ctx, 'Keyboard: panah/WASD kursor · Enter pilih · Esc batal · E akhiri fase · H bantuan · M suara · R ulang', 640, 398, 14, COLORS.dim, 'center');
  text(ctx, 'Tekan ENTER / klik untuk mulai', 640, 452, 19, '#ffe9a3', 'center', '800');
}
function drawHelp(ctx, g) {
  if (!g.help) return;
  ctx.fillStyle = 'rgba(8,12,20,0.66)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 290, 150, 700, 400);
  text(ctx, 'BANTUAN — CARA BERMAIN', 640, 192, 24, COLORS.gold, 'center', '800');
  const lines = [
    'Fase pemain: klik unit siap (●), tile biru menunjukkan jangkauan gerak BFS',
    'dengan biaya medan. Sesudah gerak, target merah = bisa diserang, hijau = disembuhkan.',
    'Pratinjau menunjukkan damage, peluang kena, perlindungan medan, dan balasan musuh.',
    'Konfirmasi dengan klik target lagi / Enter. Esc membatalkan gerak.',
    'Sesudah semua unit bertindak, tekan E: fase musuh berjalan (AI mengejar,',
    'menyerang target terlemah, Tabib Bayang menyembuhkan, boss skill area tiap 3 giliran).',
    'Menang: semua musuh kalah. Kalah: semua unit pemain gugur. Benteng memulihkan 3 HP.',
    'Pemanah jarak 2-3 (bukit +1), Penyihir percikan area 40%, Tabib pulih 11, Penunggang gerak 6.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 232 + i * 28, 15, COLORS.ink, 'center'));
  text(ctx, 'Tutup: H / Esc', 640, 492, 15, '#ffe9a3', 'center', '700');
}
export function draw(ctx, g) {
  ctx.fillStyle = COLORS.bg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawHud(ctx, g);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(ctx, g, x, y);
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 3;
  ctx.strokeRect(BOARD_X, BOARD_Y, COLS * TILE, ROWS * TILE);
  drawOverlays(ctx, g);
  for (const u of g.units) drawUnit(ctx, g, u);
  drawAnim(ctx, g);
  for (const f of g.floats) {
    const { px, py } = tileToPx(f.x, f.y);
    ctx.globalAlpha = clamp(1.15 - f.t, 0, 1);
    ctx.font = '800 22px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,12,20,0.85)';
    ctx.strokeText(f.text, px + 36, py + 4 - f.t * 22);
    ctx.fillStyle = f.color; ctx.fillText(f.text, px + 36, py + 4 - f.t * 22);
    ctx.globalAlpha = 1;
  }
  drawSidePanel(ctx, g);
  g._buttons = drawButtons(ctx, g);
  drawLegend(ctx);
  drawBanner(ctx, g);
  drawTitle(ctx, g);
  drawEndPanel(ctx, g);
  drawHelp(ctx, g);
}
