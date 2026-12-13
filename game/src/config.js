// Pasukan Lentera — stage layout, terrain table and tuning constants.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const COLS = 10;
export const ROWS = 8;
export const TILE = 72;
export const BOARD_X = 28;
export const BOARD_Y = 108;

export const TERRAIN = {
  '.': { name: 'Padang', cost: 1, def: 0, atk: 0, hitMod: 0, color: '#7fae5a', dark: '#6d9a4c' },
  F: { name: 'Hutan', cost: 2, def: 2, atk: 0, hitMod: -12, color: '#4d7c3a', dark: '#3f6830' },
  H: { name: 'Bukit', cost: 2, def: 1, atk: 2, hitMod: 5, color: '#b09a63', dark: '#97834f' },
  W: { name: 'Sungai', cost: 99, def: 0, atk: 0, hitMod: 0, color: '#3f7fbf', dark: '#356da6' },
  B: { name: 'Jembatan', cost: 1, def: 0, atk: 0, hitMod: 0, color: '#a97c50', dark: '#8d653e' },
  T: { name: 'Benteng', cost: 1, def: 3, atk: 0, hitMod: -8, color: '#9aa3ad', dark: '#7e8791' },
};
export const tileKey = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const COLORS = {
  bg: '#16202b', panel: '#1f2d3d', panelEdge: '#3a546e', ink: '#f2ead8',
  dim: '#a9bccd', gold: '#f4c95d', player: '#ffd76a', enemy: '#e86a5e',
  move: 'rgba(90,170,255,0.45)', attack: 'rgba(255,90,80,0.5)', heal: 'rgba(110,230,150,0.5)',
};
