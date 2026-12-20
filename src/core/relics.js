// Relics: passive modifiers offered 1-of-3 after each boss floor (depth % 5 === 0).
export const RELICS = {
  slowburn: { name: 'Slow Burn', desc: 'Light drains every other turn.' },
  magnet: { name: 'Magnet', desc: 'Embers within 3 tiles are pulled to you.' },
  glass: { name: 'Glass Lantern', desc: 'Sight +2, but every hit costs 2 more light.' },
};
export const MAGNET_RANGE = 3, GLASS_SIGHT = 2, GLASS_EXTRA_HIT = 2;
export const has = (g, id) => g.relics.includes(id);

// Draw up to 3 relics the player does not own yet (seeded). Returns [] if none left.
export function makeOffer(g) {
  const pool = Object.keys(RELICS).filter(id => !has(g, id));
  const out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(g.rng.int(0, pool.length - 1), 1)[0]);
  return out;
}
