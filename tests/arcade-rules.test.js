import { describe, expect, it } from 'vitest';
import { comboMultiplier, makeTargetMotion, nextCombo, scoreArcadeHit } from '../src/game/arcade-rules.js';

describe('règles d’arcade fictives', () => {
  it('accorde plus de points près du centre', () => {
    expect(scoreArcadeHit(0)).toBe(10);
    expect(scoreArcadeHit(.4)).toBe(5);
    expect(scoreArcadeHit(1.1)).toBe(1);
    expect(scoreArcadeHit(1.26)).toBe(0);
  });

  it('inclut le bord de la cible et rejette les mesures invalides', () => {
    expect(scoreArcadeHit(1.25)).toBe(1);
    expect(scoreArcadeHit(-.1)).toBe(0);
    expect(scoreArcadeHit(Number.NaN)).toBe(0);
  });

  it('fait évoluer la série et son multiplicateur', () => {
    expect(nextCombo(2, true)).toBe(3);
    expect(nextCombo(2, false)).toBe(0);
    expect(comboMultiplier(1)).toBe(1);
    expect(comboMultiplier(7)).toBe(3);
    expect(comboMultiplier(30)).toBe(5);
  });

  it('génère des mouvements dans les limites du décor', () => {
    const motion = makeTargetMotion(4, () => .5);
    expect(motion).toMatchObject({ x: 0, z: -23, id: 4 });
    expect(motion.y).toBeCloseTo(3.4);
    expect(motion.speed).toBeCloseTo(.625);
    expect(motion.amplitude).toBeCloseTo(.95);
  });
});
import { describe, expect, it } from 'vitest';
import { comboMultiplier, makeTargetMotion, nextCombo, scoreArcadeHit } from '../src/game/arcade-rules.js';

describe('règles d’arcade fictives', () => {
  it('accorde plus de points près du centre', () => {
    expect(scoreArcadeHit(0)).toBe(10);
    expect(scoreArcadeHit(.4)).toBe(5);
    expect(scoreArcadeHit(1.1)).toBe(1);
    expect(scoreArcadeHit(1.26)).toBe(0);
  });

  it('inclut le bord de la cible et rejette les mesures invalides', () => {
    expect(scoreArcadeHit(1.25)).toBe(1);
    expect(scoreArcadeHit(-.1)).toBe(0);
    expect(scoreArcadeHit(Number.NaN)).toBe(0);
  });

  it('fait évoluer la série et son multiplicateur', () => {
    expect(nextCombo(2, true)).toBe(3);
    expect(nextCombo(2, false)).toBe(0);
    expect(comboMultiplier(1)).toBe(1);
    expect(comboMultiplier(7)).toBe(3);
    expect(comboMultiplier(30)).toBe(5);
  });

  it('génère des mouvements dans les limites du décor', () => {
    const motion = makeTargetMotion(4, () => .5);
    expect(motion).toMatchObject({ x: 0, y: 3.4, z: -23, id: 4 });
    expect(motion.speed).toBeCloseTo(.625);
    expect(motion.amplitude).toBeCloseTo(.95);
  });
});
