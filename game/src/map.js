// A run is fifteen rooms: three flooded floors, four branching rooms each,
// and a boss who closes the floor. The Tide rises when a floor is cleared.
export const ROOM = {
  battle: { glyph: "⚔", label: "Battle" }, elite: { glyph: "☠", label: "Elite" },
  shop:   { glyph: "🪙", label: "Pawnbroker" }, event: { glyph: "?", label: "Event" },
  rest:   { glyph: "🕯", label: "Inkwell Rest" }, boss: { glyph: "👑", label: "BOSS" },
};
const POOL = ["battle","battle","battle","elite","shop","event","rest","battle"];

export function buildMap(rng) {
  const floors = [];
  for (let floor = 1; floor <= 3; floor++) {
    const rows = [];
    for (let row = 0; row < 4; row++) {
      const width = row === 0 ? 2 : 2 + Math.floor(rng() * 2); // 2-3 choices
      const nodes = [];
      for (let i = 0; i < width; i++) {
        let type = POOL[Math.floor(rng() * POOL.length)];
        if (row === 0) type = "battle";
        if (row === 3 && i === 0) type = "rest";
        nodes.push({ floor, row, col: i, type, done: false });
      }
      rows.push(nodes);
    }
    floors.push({ floor, rows, boss: { floor, row: 4, col: 0, type: "boss", done: false } });
  }
  return floors; // 3 floors x (4 rooms + boss) = 15 rooms per run
}
export const totalRooms = (map) => map.reduce((n, f) => n + f.rows.length + 1, 0);
