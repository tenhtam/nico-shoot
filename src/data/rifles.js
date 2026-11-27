export const RIFLES = Object.freeze([
  { id: '22lr', name: '.22 LR', bullet: '40 gr ogive ronde', bulletMassGr: 40, muzzleVelocityMps: 327, ballisticCoefficient: .130, dragModel: 'G1', twistRatio: 16, barrelLengthIn: 20, weaponMassKg: 4.6, zeroDistanceM: 50, mechanicalAccuracyMoa: .6, scope: '8–32×56', scopeMin: 8, scopeMax: 32, focalPlane: 2, scopeHeightM: .045, powderChargeGr: 2, stabilitySg: 1.6, maxDistanceM: 500 },
  { id: '223rem', name: '.223 Rem', bullet: '77 gr HPBT', bulletMassGr: 77, muzzleVelocityMps: 835, ballisticCoefficient: .190, dragModel: 'G7', twistRatio: 8, barrelLengthIn: 24, weaponMassKg: 5.4, zeroDistanceM: 100, mechanicalAccuracyMoa: .7, scope: '15–55×52', scopeMin: 15, scopeMax: 55, focalPlane: 2, scopeHeightM: .050, powderChargeGr: 24, stabilitySg: 1.35, maxDistanceM: 1500 },
  { id: '65cm', name: '6,5 Creedmoor', bullet: '140 gr ELD-M', bulletMassGr: 140, muzzleVelocityMps: 825, ballisticCoefficient: .326, dragModel: 'G7', twistRatio: 8, barrelLengthIn: 26, weaponMassKg: 6.4, zeroDistanceM: 100, mechanicalAccuracyMoa: .5, scope: '6–36×56', scopeMin: 6, scopeMax: 36, focalPlane: 1, scopeHeightM: .052, powderChargeGr: 41.5, stabilitySg: 1.75, maxDistanceM: 1500 },
  { id: '308win', name: '.308 Win', bullet: '175 gr HPBT', bulletMassGr: 175, muzzleVelocityMps: 790, ballisticCoefficient: .243, dragModel: 'G7', twistRatio: 10, barrelLengthIn: 24, weaponMassKg: 6.8, zeroDistanceM: 100, mechanicalAccuracyMoa: .6, scope: '15–55×52', scopeMin: 15, scopeMax: 55, focalPlane: 2, scopeHeightM: .054, powderChargeGr: 44, stabilitySg: 1.6, maxDistanceM: 1500 },
  { id: '300wm', name: '.300 Win Mag', bullet: '215 gr Hybrid', bulletMassGr: 215, muzzleVelocityMps: 865, ballisticCoefficient: .354, dragModel: 'G7', twistRatio: 10, barrelLengthIn: 26, weaponMassKg: 7.6, zeroDistanceM: 100, mechanicalAccuracyMoa: .6, scope: '10–60×52', scopeMin: 10, scopeMax: 60, focalPlane: 2, scopeHeightM: .058, powderChargeGr: 72, stabilitySg: 1.45, maxDistanceM: 1500 }
]);

export function rifleById(id) {
  const rifle = RIFLES.find((candidate) => candidate.id === id);
  if (!rifle) throw new RangeError('Carabine inconnue : ' + id);
  return rifle;
}
