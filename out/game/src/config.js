// Level shapes and tuning for Lantern Frog. Each level is a bigger,
// darker maze with more brass gates between the frog and the golden door.

export const TILE = { WALL: 0, FLOOR: 1, GATE: 2 };

export const VIEW = { width: 880, height: 800, tilesX: 15, tilesY: 13 };

export function levelConfig(level) {
  const n = Math.max(1, level);
  return {
    level: n,
    cols: 19 + Math.min(16, (n - 1) * 4),          // odd, maze cells across
    rows: 15 + Math.min(12, (n - 1) * 3),
    gates: Math.min(3, Math.floor((n + 1) / 2)),   // brass gates on the route
    oilFlasks: 3 + Math.min(4, n),
    keys: Math.min(3, Math.floor((n + 1) / 2)) + 1,
    startOil: 100,
    oilPerStep: 0.32 + n * 0.035,                  // wrong turns cost oil
    oilPerSecond: 0.22 + n * 0.03,
    lanternRadius: Math.max(3.4, 5.2 - n * 0.35),  // darker as you descend
    braid: 0.10 + Math.min(0.12, n * 0.02),         // loops, so routes can differ
  };
}

export const SCORE = { step: -1, flask: 40, key: 60, gate: 80, door: 500, oilLeft: 4, chalkUsed: -5 };
