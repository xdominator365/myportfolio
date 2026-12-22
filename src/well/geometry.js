// The plan of the well. A square spiral cut into the ground, one side per week:
// six steps for Monday to Saturday, then a corner landing for the Sunday rest.
export const RISER = 0.2; // height of one day
const TREAD = 1.4; // how far each turn steps inwards
const INNER = 4.5; // half-width of the opening at the water
export const TOTAL = 365;
export const WEEKS = 61;
const DEEP_WEEKS = 9; // weeks that already exist under the water
export const DROP = RISER * 24; // four weeks bring you back round, one turn lower
export const WATER_Y = -(TOTAL * RISER) - 0.28;

const NORMALS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
export const reach = (week) => INNER + (TREAD * (WEEKS - 1 - week)) / 4;
const at = (k, out, along) => {
  const [nx, nz] = NORMALS[k];
  const [ax, az] = NORMALS[(k + 1) % 4];
  return [nx * out + ax * along, nz * out + az * along];
};
const FAR = [0, 900, 0];

// Every block of stone: { x, y, z (top centre), sx, sy, sz, day, lampA, lampB }
export function buildWell() {
  const blocks = [];
  const lamps = [];
  const stepSpan = (week) => {
    const start = -reach(week - 1) + TREAD;
    const end = reach(week + 1) - TREAD;
    return { start, w: (end - start) / 6 };
  };
  const lampAt = (week, i) => {
    const { start, w } = stepSpan(week);
    const day = week * 6 + i + 1;
    const [x, z] = at(week % 4, reach(week) - TREAD + 0.1, start + w * (i + 0.5));
    return [x, -day * RISER + 0.1, z];
  };
  const add = (k, out, along, top, depth, height, width, day, lampA, lampB) => {
    const [x, z] = at(k, out, along);
    const flat = k % 2 === 0; // normals 0 and 2 run along z
    blocks.push({ x, z, top, sy: height, sx: flat ? width : depth, sz: flat ? depth : width, day, lampA, lampB });
  };

  for (let week = 0; week < WEEKS + DEEP_WEEKS; week++) {
    const k = week % 4;
    const p = reach(week);
    if (p - TREAD < 0.3) break;
    const { start, w } = stepSpan(week);
    for (let i = 0; i < 6; i++) {
      const day = week * 6 + i + 1;
      const top = -day * RISER;
      const real = day <= TOTAL;
      const mine = real ? lampAt(week, i) : FAR;
      const below = day + 24 <= TOTAL ? lampAt(week + 4, i) : FAR;
      add(k, p - TREAD / 2, start + w * (i + 0.5), top, TREAD, DROP + 1.6, w, day, mine, below);
      if (real) lamps.push({ day, pos: mine });

      // Double flights in relief on the wall under each step, the way Chand Baori is cut.
      if (day + 24 <= TOTAL + 6) {
        const layers = 6;
        const h = (DROP - 0.35) / layers;
        for (let j = 0; j < layers; j++) {
          const foot = j === 0 ? 1.4 : 0;
          const depth = 0.62 - j * 0.07;
          add(k, p - TREAD - depth / 2, start + w * (i + 0.5), top - DROP + h * (j + 1) + 0.1, depth, h + foot, w * (0.94 - j * 0.15), day, mine, below);
        }
      }
    }
    // Sunday: a flat landing in the corner, level with Saturday.
    const out = p - TREAD / 2;
    const along = reach(week + 1) - TREAD / 2;
    add(k, out, along, -(week * 6 + 6) * RISER, TREAD, DROP + 1.6, TREAD, week * 6 + 6, week < WEEKS ? lampAt(week, 5) : FAR, FAR);
  }
  // The ground the well is cut from.
  for (let k = 0; k < 4; k++) add(k, reach(k) + 100, 0, 0, 200, 9, 500, 9999, lampAt(k, 2), FAR);
  return { blocks, lamps };
}
