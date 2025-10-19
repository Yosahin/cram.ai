// server/services/rewardService.js
export function computeRewards(difficulty) {
  const d = Math.max(1, Math.min(5, Number(difficulty) || 1));
  return { xp: 5 * d, money: 10 * d };
}

export function nextDifficulty(current, wasCorrect) {
  const cur = Math.max(1, Math.min(5, Number(current) || 3));
  if (wasCorrect) return Math.min(5, cur + 1);
  return Math.max(1, cur - 1);
}
