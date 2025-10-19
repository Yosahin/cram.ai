// server/services/gameState.js
const lastQuestion = new Map(); // key -> { correctKey, difficulty, expiresAt }
const difficultyStore = new Map(); // key -> Number (1..5)

function keyOf(userId, courseId, nodeKey) {
  return `${userId}:${courseId}:${nodeKey}`;
}

export function getDifficulty(userId, courseId, nodeKey) {
  const k = keyOf(userId, courseId, nodeKey);
  return difficultyStore.get(k) ?? 3;
}

export function setDifficulty(userId, courseId, nodeKey, difficulty) {
  const k = keyOf(userId, courseId, nodeKey);
  difficultyStore.set(k, Math.max(1, Math.min(5, difficulty)));
}

export function setLastQuestion(userId, courseId, nodeKey, { correctKey, difficulty }) {
  const k = keyOf(userId, courseId, nodeKey);
  lastQuestion.set(k, {
    correctKey,
    difficulty,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });
}

export function getLastQuestion(userId, courseId, nodeKey) {
  const k = keyOf(userId, courseId, nodeKey);
  const q = lastQuestion.get(k);
  if (!q) return null;
  if (Date.now() > q.expiresAt) {
    lastQuestion.delete(k);
    return null;
  }
  return q;
}

export function clearLastQuestion(userId, courseId, nodeKey) {
  const k = keyOf(userId, courseId, nodeKey);
  lastQuestion.delete(k);
}
