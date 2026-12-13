// Unit classes for Pasukan Lentera: silhouette glyph, stats, weapons and skills.
export const CLASSES = {
  lant: { name: 'Penjaga Lentera', short: 'LANT', side: 'player', glyph: 'shield', hp: 27, atk: 9, def: 3, move: 4, minR: 1, maxR: 1, hit: 92, color: '#ffd76a', desc: 'Melee tangguh, benteng hidup tim.' },
  sinta: { name: 'Pemanah Senja', short: 'SINTA', side: 'player', glyph: 'bow', hp: 18, atk: 8, def: 1, move: 4, minR: 2, maxR: 3, hit: 86, color: '#8fd18b', desc: 'Jarak 2-3; bukit menambah jarak.' },
  kabut: { name: 'Penyihir Kabut', short: 'KABUT', side: 'player', glyph: 'orb', hp: 16, atk: 10, def: 0, move: 3, minR: 1, maxR: 2, hit: 82, color: '#b49ae0', splash: 0.4, desc: 'Sihir area: tetangga target kena 40%.' },
  wulan: { name: 'Tabib Bulan', short: 'WULAN', side: 'player', glyph: 'cross', hp: 19, atk: 4, def: 1, move: 4, minR: 1, maxR: 2, hit: 90, color: '#7fd4d9', heal: 11, desc: 'Memulihkan 11 HP kawan jarak 1-2.' },
  raka: { name: 'Penunggang Fajar', short: 'RAKA', side: 'player', glyph: 'horse', hp: 21, atk: 7, def: 2, move: 6, minR: 1, maxR: 1, hit: 88, color: '#f2a65a', desc: 'Gerak 6: menyapu sayap dan jembatan.' },
  grum: { name: 'Prajurit Gelap', short: 'GRUM', side: 'enemy', glyph: 'sword', hp: 18, atk: 7, def: 1, move: 4, minR: 1, maxR: 1, hit: 85, color: '#e86a5e', desc: 'Infanteri pasukan bayang.' },
  sora: { name: 'Pemanah Bayang', short: 'SORA', side: 'enemy', glyph: 'bow', hp: 14, atk: 7, def: 0, move: 4, minR: 2, maxR: 3, hit: 84, color: '#d97b8c', desc: 'Menembak dari hutan dan bukit.' },
  mira: { name: 'Tabib Bayang', short: 'MIRA', side: 'enemy', glyph: 'cross', hp: 15, atk: 3, def: 0, move: 4, minR: 1, maxR: 2, hit: 88, color: '#c98bd9', heal: 8, desc: 'Memulihkan pasukan bayang.' },
  kapten: { name: 'Kapten Gelap', short: 'KAPTEN', side: 'enemy', glyph: 'crown', hp: 30, atk: 10, def: 3, move: 4, minR: 1, maxR: 1, hit: 88, color: '#ff8c42', boss: true, desc: 'Boss peta 1. Skill area tiap 3 giliran.' },
  raja: { name: 'Raja Bayang', short: 'RAJA', side: 'enemy', glyph: 'crown', hp: 38, atk: 11, def: 4, move: 4, minR: 1, maxR: 2, hit: 87, color: '#ff5e7a', boss: true, splash: 0.3, desc: 'Boss akhir. Skill area tiap 3 giliran.' },
};
let nextId = 1;
export function makeUnit(classId, x, y) {
  const c = CLASSES[classId];
  return {
    id: nextId++, classId, name: c.name, short: c.short, side: c.side, glyph: c.glyph,
    x, y, hp: c.hp, maxHp: c.hp, atk: c.atk, def: c.def, move: c.move,
    minR: c.minR, maxR: c.maxR, hit: c.hit, color: c.color, desc: c.desc,
    heal: c.heal || 0, splash: c.splash || 0, boss: !!c.boss, acted: false, alive: true,
  };
}
export function resetUnitIds() { nextId = 1; }
