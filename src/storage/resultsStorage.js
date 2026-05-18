import AsyncStorage from "@react-native-async-storage/async-storage";

const HISTORY_KEY = "@calculo-mental/history";
const BEST_SCORES_KEY = "@calculo-mental/best-scores";
const HISTORY_LIMIT = 25;

async function readJson(key, fallback) {
  try {
    const value = await AsyncStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.warn(`No se pudo leer ${key}`, error);
    return fallback;
  }
}

async function writeJson(key, value) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`No se pudo guardar ${key}`, error);
  }
}

export async function loadHistory() {
  return readJson(HISTORY_KEY, []);
}

export async function loadBestScores() {
  return readJson(BEST_SCORES_KEY, {});
}

export async function saveRound(summary) {
  const [history, bestScores] = await Promise.all([loadHistory(), loadBestScores()]);
  const nextHistory = [summary, ...history].slice(0, HISTORY_LIMIT);
  const bestKey = `${summary.modeKey}:${summary.difficultyKey}`;
  const currentBest = bestScores[bestKey];
  const nextBestScores = {
    ...bestScores,
    [bestKey]: !currentBest || summary.score > currentBest.score
      ? {
          score: summary.score,
          accuracy: summary.stats.accuracy,
          date: summary.finishedAt,
          modeLabel: summary.modeLabel,
          difficultyLabel: summary.difficultyLabel
        }
      : currentBest
  };

  await Promise.all([
    writeJson(HISTORY_KEY, nextHistory),
    writeJson(BEST_SCORES_KEY, nextBestScores)
  ]);

  return {
    history: nextHistory,
    bestScores: nextBestScores
  };
}

export async function clearStoredResults() {
  await Promise.all([
    AsyncStorage.removeItem(HISTORY_KEY),
    AsyncStorage.removeItem(BEST_SCORES_KEY)
  ]);
}
