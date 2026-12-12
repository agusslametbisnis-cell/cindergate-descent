// Branching room map: 7 floors of choices ending at the Gate Warden.
export const ROOM_ICONS = { battle:'⚔', elite:'☠', rest:'♨', event:'?', boss:'♚', start:'✦' };
export const ROOM_NAMES = { battle:'Battle', elite:'Elite', rest:'Rest Site',
                            event:'Strange Door', boss:'THE GATE WARDEN', start:'Gate Steps' };

export function generateMap(rng) {
  const floors = [];
  const kinds = [
    ['battle','battle'],
    ['battle','event','battle'],
    ['elite','battle','rest'],
    ['battle','rest','elite'],
    ['event','battle','battle'],
    ['rest','elite','rest'],
  ];
  kinds.forEach((row, f) => {
    floors.push(row.map((kind, i) => ({
      id: `${f}-${i}`, floor: f, col: i, kind,
      x: (i + 1) / (row.length + 1), y: f / 7,
      next: [], done: false,
    })));
  });
  floors.push([{ id:'6-0', floor:6, col:0, kind:'boss', x:0.5, y:6/7, next:[], done:false }]);
  for (let f = 0; f < floors.length - 1; f++) {
    for (const room of floors[f]) {
      const targets = floors[f + 1].filter(t => Math.abs(t.x - room.x) < 0.45);
      room.next = (targets.length ? targets : floors[f + 1]).map(t => t.id);
    }
    // guarantee every room above is reachable from somewhere below
    for (const t of floors[f + 1]) {
      if (!floors[f].some(r => r.next.includes(t.id))) {
        const nearest = floors[f].reduce((a, b) =>
          Math.abs(b.x - t.x) < Math.abs(a.x - t.x) ? b : a);
        nearest.next.push(t.id);
      }
    }
  }
  return floors;
}
export function roomById(floors, id) {
  for (const row of floors) for (const r of row) if (r.id === id) return r;
  return null;
}
