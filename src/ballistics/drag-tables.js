export const DRAG_TABLES = Object.freeze({
  G7: [[0, .1198], [.5, .1194], [.7, .1194], [.8, .1230], [.85, .1284], [.9, .1399], [.95, .1684], [.975, .2240], [1, .3803], [1.025, .4023], [1.05, .4043], [1.1, .4014], [1.2, .3888], [1.3, .3760], [1.5, .3504], [1.8, .3155], [2, .2980], [2.5, .2693], [3, .2484], [4, .2205]],
  G1: [[0, .2629], [.5, .2032], [.7, .2165], [.8, .2546], [.9, .3415], [.95, .3990], [1, .4805], [1.05, .5419], [1.1, .5939], [1.2, .6448], [1.3, .6605], [1.5, .6513], [2, .5934], [2.5, .5420], [3, .5020]]
});

// Coefficients G1/G7 fournis dans le cahier des charges; interpolation linéaire entre Mach.
export function dragCoefficient(model, mach) {
  const table = DRAG_TABLES[model];
  if (!table) throw new RangeError('Modèle de traînée inconnu : ' + model);
  if (!Number.isFinite(mach) || mach < 0) throw new RangeError('Le nombre de Mach doit être positif.');
  if (mach <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i += 1) {
    const [upperMach, upperCd] = table[i];
    if (mach <= upperMach) {
      const [lowerMach, lowerCd] = table[i - 1];
      const ratio = (mach - lowerMach) / (upperMach - lowerMach);
      return lowerCd + ratio * (upperCd - lowerCd);
    }
  }
  return table[table.length - 1][1];
}
