import { describe, expect, it } from 'vitest';
import { atmosphere } from '../src/ballistics/atmosphere.js';
import { dragCoefficient } from '../src/ballistics/drag-tables.js';
import { calculateDope, solveLaunchAngle } from '../src/ballistics/dope.js';
import { integrateTrajectory } from '../src/ballistics/solver.js';
import { rifleById } from '../src/data/rifles.js';

function withinTenPercent(actual, expected) {
  expect(Math.abs(actual - expected) / expected).toBeLessThanOrEqual(0.1);
}

describe('tables de traînée et atmosphère', () => {
  it('interpole les coefficients entre deux valeurs de Mach', () => {
    expect(dragCoefficient('G7', .925)).toBeCloseTo((.1399 + .1684) / 2, 5);
  });

  it('calcule l’atmosphère standard', () => {
    const air = atmosphere();
    expect(air.pressurePa).toBeCloseTo(101325, 0);
    expect(air.densityKgM3).toBeCloseTo(1.225, 2);
    expect(air.speedOfSoundMps).toBeCloseTo(340.3, 0);
  });
});

describe('validation balistique à 1000 m', () => {
  it('calcule la table 6,5 Creedmoor', () => {
    const dope = calculateDope(rifleById('65cm'), 1000);
    withinTenPercent(dope.elevationMrad, 10.2);
    withinTenPercent(dope.remainingVelocityMps, 420);
    withinTenPercent(Math.abs(dope.windDriftMradPerMps), .49);
  });

  it('calcule la table .308 Win', () => {
    const dope = calculateDope(rifleById('308win'), 1000);
    withinTenPercent(dope.elevationMrad, 14.4);
    withinTenPercent(dope.remainingVelocityMps, 317);
  });

  it('calcule la table .300 Win Mag', () => {
    withinTenPercent(calculateDope(rifleById('300wm'), 1000).elevationMrad, 8.6);
  });

  it('reproduit les repères .22 LR après son zéro à 50 m', () => {
    const rifle = rifleById('22lr');
    withinTenPercent(calculateDope(rifle, 100).elevationMrad, 2.3);
    withinTenPercent(calculateDope(rifle, 300).elevationMrad, 16);
  });

  it('modélise un vent venant de 3 h vers la gauche (z négatif)', () => {
    const rifle = rifleById('65cm');
    const angle = solveLaunchAngle(rifle, 1000);
    const result = integrateTrajectory(rifle, { distanceM: 1000, launchAngleRad: angle, wind: { z: -1 } });
    expect(result.windDriftM).toBeLessThan(0);
  });
});
