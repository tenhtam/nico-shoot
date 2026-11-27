import { atmosphere as makeAtmosphere, GRAVITY, STANDARD_ATMOSPHERE } from './atmosphere.js';
import { dragCoefficient } from './drag-tables.js';

const OMEGA_EARTH = 7.2921159e-5;
const DRAG_UNIT_CONVERSION = 703.0696;

function interpolate(a, b, ratio) {
  return a + (b - a) * ratio;
}

export function integrateTrajectory(rifle, {
  distanceM,
  air = STANDARD_ATMOSPHERE,
  wind = { x: 0, y: 0, z: 0 },
  launchAngleRad = 0,
  stepS = 0.0005,
  coriolis = false,
  latitudeDeg = 46,
  recordPath = false
} = {}) {
  if (!rifle || !Number.isFinite(distanceM) || distanceM <= 0) throw new RangeError('La distance doit être positive.');
  if (!Number.isFinite(stepS) || stepS <= 0 || stepS > 0.01) throw new RangeError('Le pas de calcul doit être compris entre 0 et 10 ms.');
  const conditions = makeAtmosphere(air);
  const airVelocity = { x: wind.x ?? 0, y: wind.y ?? 0, z: wind.z ?? 0 };
  if (![airVelocity.x, airVelocity.y, airVelocity.z].every(Number.isFinite)) throw new TypeError('Le vent doit être un vecteur numérique.');

  let state = {
    x: 0,
    y: -(rifle.scopeHeightM ?? 0.05),
    z: 0,
    vx: rifle.muzzleVelocityMps * Math.cos(launchAngleRad),
    vy: rifle.muzzleVelocityMps * Math.sin(launchAngleRad),
    vz: 0,
    timeS: 0
  };
  if (![state.vx, state.vy].every(Number.isFinite) || state.vx <= 0) throw new RangeError('Données d’arme ou angle de départ invalides.');
  const path = recordPath ? [{ x: state.x, y: state.y, z: state.z, timeS: 0 }] : undefined;
  let previous = state;
  let steps = 0;

  while (state.x < distanceM && state.timeS < 20) {
    previous = state;
    const relative = {
      x: state.vx - airVelocity.x,
      y: state.vy - airVelocity.y,
      z: state.vz - airVelocity.z
    };
    const relativeSpeed = Math.hypot(relative.x, relative.y, relative.z);
    if (relativeSpeed <= 0) throw new RangeError('Vitesse relative de la balle invalide.');
    const mach = relativeSpeed / conditions.speedOfSoundMps;
    const cd = dragCoefficient(rifle.dragModel, mach);
    // Modèle point-masse : formule de traînée fournie, accélération opposée à la vitesse relative à l’air.
    const dragMps2 = conditions.densityKgM3 * cd * relativeSpeed ** 2 * Math.PI
      / (8 * rifle.ballisticCoefficient * DRAG_UNIT_CONVERSION);
    const ax = -dragMps2 * relative.x / relativeSpeed;
    const ay = -GRAVITY - dragMps2 * relative.y / relativeSpeed;
    const az = -dragMps2 * relative.z / relativeSpeed;
    const vx = state.vx + ax * stepS;
    const vy = state.vy + ay * stepS;
    const vz = state.vz + az * stepS;
    state = {
      x: state.x + vx * stepS,
      y: state.y + vy * stepS,
      z: state.z + vz * stepS,
      vx,
      vy,
      vz,
      timeS: state.timeS + stepS
    };
    steps += 1;
    if (recordPath && steps % 20 === 0) path.push({ x: state.x, y: state.y, z: state.z, timeS: state.timeS });
    if (steps > 200000) throw new RangeError('Le calcul balistique a dépassé sa limite de sécurité.');
  }
  if (state.x < distanceM) throw new RangeError('La balle n’atteint pas la distance demandée.');

  const ratio = (distanceM - previous.x) / (state.x - previous.x);
  const atTarget = {
    x: distanceM,
    y: interpolate(previous.y, state.y, ratio),
    z: interpolate(previous.z, state.z, ratio),
    vx: interpolate(previous.vx, state.vx, ratio),
    vy: interpolate(previous.vy, state.vy, ratio),
    vz: interpolate(previous.vz, state.vz, ratio),
    timeS: interpolate(previous.timeS, state.timeS, ratio)
  };
  const gyroscopicDriftM = 0.0254 * 1.25 * ((rifle.stabilitySg ?? 1.4) + 1.2) * atTarget.timeS ** 1.83
    * (rifle.twistDirection ?? 1);
  // Simplification demandée : Coriolis horizontal uniquement, latitude 46° par défaut.
  const coriolisDriftM = coriolis ? OMEGA_EARTH * distanceM * Math.sin(latitudeDeg * Math.PI / 180) * atTarget.timeS : 0;
  const pathWithTarget = recordPath
    ? [...path, { x: distanceM, y: atTarget.y, z: atTarget.z + gyroscopicDriftM + coriolisDriftM, timeS: atTarget.timeS }]
    : undefined;
  const impactZ = atTarget.z + gyroscopicDriftM + coriolisDriftM;
  const remainingVelocityMps = Math.hypot(atTarget.vx, atTarget.vy, atTarget.vz);
  return Object.freeze({
    ...atTarget,
    z: impactZ,
    windDriftM: atTarget.z,
    gyroscopicDriftM,
    coriolisDriftM,
    remainingVelocityMps,
    mach: remainingVelocityMps / conditions.speedOfSoundMps,
    energyJ: 0.5 * (rifle.bulletMassGr * 0.00006479891) * remainingVelocityMps ** 2,
    path: pathWithTarget
  });
}
