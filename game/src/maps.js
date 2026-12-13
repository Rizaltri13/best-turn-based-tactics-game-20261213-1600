// Two battle maps. Terrain letters match config.TERRAIN; spawns are [classId, x, y].
export const MAPS = [
  {
    name: 'Peta 1 — Tepi Sungai Lentera',
    goal: 'Kalahkan Kapten Gelap dan pasukannya',
    terrain: [
      '..F....F..',
      '.F..WW..H.',
      '....WW.F..',
      '.H..BB....',
      '....WW..F.',
      '.F..WW....',
      '..T.WW.H..',
      '....WW....',
    ],
    player: [['lant', 1, 3], ['sinta', 0, 2], ['kabut', 0, 4], ['wulan', 1, 5], ['raka', 0, 6]],
    enemy: [['grum', 7, 1], ['grum', 8, 3], ['sora', 9, 2], ['grum', 7, 5], ['sora', 8, 6], ['kapten', 9, 4]],
  },
  {
    name: 'Peta 2 — Benteng Bayang',
    goal: 'Rebut benteng: kalahkan Raja Bayang',
    terrain: [
      '.F..HH..F.',
      '...F..F.T.',
      '.H.WWWW...',
      '...WBBW.F.',
      '.F.WWWW.H.',
      '....FF....',
      '.T..H..F..',
      '..F....T..',
    ],
    player: [['lant', 0, 3], ['sinta', 0, 2], ['kabut', 0, 4], ['wulan', 1, 5], ['raka', 0, 6]],
    enemy: [['grum', 6, 1], ['sora', 9, 1], ['grum', 7, 3], ['mira', 8, 2], ['grum', 6, 5], ['sora', 9, 5], ['grum', 7, 6], ['raja', 9, 3]],
  },
];
export function terrainAt(map, x, y) {
  return map.terrain[y][x];
}
