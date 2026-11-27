export const ROUND_DURATION_SECONDS = 60;
export const GAME_TARGET_RADIUS = 1.25;

export function scoreArcadeHit(distanceFromCenter, targetRadius = GAME_TARGET_RADIUS) {
  if (!Number.isFinite(distanceFromCenter) || !Number.isFinite(targetRadius) || distanceFromCenter < 0 || targetRadius <= 0) return 0;
  const ratio = distanceFromCenter / targetRadius;
  if (ratio > 1) return 0;
  if (ratio <= 0.2) return 10;
  if (ratio <= 0.55) return 5;
  return 1;
}

export function nextCombo(currentCombo, hit) {
  if (!hit) return 0;
  return Math.max(0, Math.floor(currentCombo)) + 1;
}

export function comboMultiplier(combo) {
  return Math.min(5, 1 + Math.floor(Math.max(0, combo - 1) / 3));
}

export function makeTargetMotion(index, random = Math.random) {
  const sample = () => Math.min(1, Math.max(0, random()));
  return Object.freeze({
    x: (sample() - 0.5) * 9,
    y: 1.8 + sample() * 3.2,
    z: -16 - sample() * 14,
    phase: sample() * Math.PI * 2,
    speed: 0.35 + sample() * 0.55,
    amplitude: 0.4 + sample() * 1.1,
    id: index
  });
}
