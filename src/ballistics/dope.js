import { STANDARD_ATMOSPHERE } from './atmosphere.js';
import { integrateTrajectory } from './solver.js';

const MOA_TO_RAD = Math.PI / (180 * 60);
const GRAIN_TO_KG = 0.00006479891;

export function solveLaunchAngle(rifle, distanceM, { air = STANDARD_ATMOSPHERE, wind, targetHeightM = 0 } = {}) {
  if (!Number.isFinite(distanceM) || distanceM <= 0) throw new RangeError('La distance doit être positive.');
  const heightAtAngle = (angle) => integrateTrajectory(rifle, {
    distanceM,
    air,
    wind,
    launchAngleRad: angle
  }).y - targetHeightM;
  let low = -0.05;
  let high = 0.1;
  let lowHeight = heightAtAngle(low);
  let highHeight = heightAtAngle(high);
  if (lowHeight * highHeight > 0) throw new RangeError('Impossible de résoudre l’angle pour cette distance.');
  for (let i = 0; i < 36; i += 1) {
    const middle = (low + high) / 2;
    const middleHeight = heightAtAngle(middle);
    if (Math.abs(middleHeight) < 0.00001) return middle;
    if (lowHeight * middleHeight <= 0) {
      high = middle;
      highHeight = middleHeight;
    } else {
      low = middle;
      lowHeight = middleHeight;
    }
  }
  return (low + high) / 2;
}

export function calculateDope(rifle, distanceM, {
  air = STANDARD_ATMOSPHERE,
  windDirectionZ = -1,
  coriolis = false,
  latitudeDeg = 46
} = {}) {
  const zeroAngleRad = solveLaunchAngle(rifle, rifle.zeroDistanceM);
  const requiredAngleRad = solveLaunchAngle(rifle, distanceM, { air });
  const calm = integrateTrajectory(rifle, {
    distanceM,
    air,
    launchAngleRad: requiredAngleRad,
    coriolis,
    latitudeDeg
  });
  const withOneMpsWind = integrateTrajectory(rifle, {
    distanceM,
    air,
    wind: { z: windDirectionZ },
    launchAngleRad: requiredAngleRad,
    coriolis,
    latitudeDeg
  });
  const windDriftMradPerMps = (withOneMpsWind.windDriftM - calm.windDriftM) / distanceM * 1000;
  return Object.freeze({
    distanceM,
    elevationMrad: (requiredAngleRad - zeroAngleRad) * 1000,
    windDriftMradPerMps,
    gyroscopicDriftMrad: calm.gyroscopicDriftM / distanceM * 1000,
    remainingVelocityMps: calm.remainingVelocityMps,
    timeOfFlightS: calm.timeS,
    energyJ: calm.energyJ,
    mach: calm.mach,
    requiredAngleRad,
    zeroAngleRad
  });
}

export function firingTable(rifle, distanceM, options = {}) {
  const distances = [distanceM - 200, distanceM - 100, distanceM, distanceM + 100, distanceM + 200]
    .filter((value) => value > 0 && value <= rifle.maxDistanceM);
  return distances.map((range) => calculateDope(rifle, range, options));
}

export function freeRecoil(rifle, gasVelocityMps = 1500) {
  // Hypothèse faute de vitesse de gaz fournie : 1 500 m/s, valeur constante à remplacer par des données mesurées.
  const bulletKg = rifle.bulletMassGr * GRAIN_TO_KG;
  const powderKg = rifle.powderChargeGr * GRAIN_TO_KG;
  const recoilVelocityMps = (bulletKg * rifle.muzzleVelocityMps + powderKg * gasVelocityMps) / rifle.weaponMassKg;
  return Object.freeze({
    recoilVelocityMps,
    recoilEnergyJ: 0.5 * rifle.weaponMassKg * recoilVelocityMps ** 2,
    gasVelocityAssumptionMps: gasVelocityMps
  });
}

export function shotDispersion(rifle, distanceM, random = Math.random) {
  // Le MOA est converti en écart-type angulaire; la vitesse initiale utilise la plage 4–5 m/s demandée.
  const sigmaRad = rifle.mechanicalAccuracyMoa * MOA_TO_RAD / 2.45;
  const normal = () => {
    const u1 = Math.max(Number.EPSILON, random());
    const u2 = random();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
  return Object.freeze({
    horizontalM: normal() * sigmaRad * distanceM,
    verticalM: normal() * sigmaRad * distanceM,
    muzzleVelocityOffsetMps: normal() * 4.5
  });
}
