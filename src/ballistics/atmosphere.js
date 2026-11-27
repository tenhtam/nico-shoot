export const GRAVITY = 9.80665;
export const STANDARD_ATMOSPHERE = Object.freeze({ temperatureC: 15, altitudeM: 0 });

export function atmosphere({ temperatureC = 15, altitudeM = 0 } = {}) {
  if (!Number.isFinite(temperatureC) || !Number.isFinite(altitudeM)) {
    throw new TypeError('La température et l’altitude doivent être numériques.');
  }
  const temperatureK = temperatureC + 273.15;
  if (temperatureK <= 0) throw new RangeError('La température doit rester au-dessus du zéro absolu.');
  const pressurePa = 101325 * (1 - 2.25577e-5 * altitudeM) ** 5.25588;
  if (!Number.isFinite(pressurePa) || pressurePa <= 0) throw new RangeError('Altitude hors du domaine du modèle atmosphérique.');
  return Object.freeze({
    temperatureC,
    altitudeM,
    pressurePa,
    densityKgM3: pressurePa / (287.05 * temperatureK),
    speedOfSoundMps: 331.3 * Math.sqrt(1 + temperatureC / 273.15)
  });
}
