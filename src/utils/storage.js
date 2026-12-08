const STORAGE_KEY = 'fresnal_autoclave_save_v1';

const DEFAULT_SAVE = {
  unlockedLevel: 1,
  completedLevels: [],
  bestScores: { 1: 0, 2: 0, 3: 0, 4: 0 },
  bestTimes: { 1: null, 2: null, 3: null, 4: null },
  soundEnabled: true,
  musicEnabled: true,
  sfxVolume: 0.7,
  musicVolume: 0.35
};

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      bestScores: { ...DEFAULT_SAVE.bestScores, ...(parsed.bestScores || {}) },
      bestTimes: { ...DEFAULT_SAVE.bestTimes, ...(parsed.bestTimes || {}) }
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function saveProgress(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function recordLevelCompletion(levelId, score, timeSeconds) {
  const state = loadProgress();
  if (!state.completedLevels.includes(levelId)) {
    state.completedLevels.push(levelId);
  }
  if (levelId < 4 && state.unlockedLevel < levelId + 1) {
    state.unlockedLevel = levelId + 1;
  }
  if (score > (state.bestScores[levelId] || 0)) {
    state.bestScores[levelId] = score;
  }
  const prevTime = state.bestTimes[levelId];
  if (prevTime === null || timeSeconds < prevTime) {
    state.bestTimes[levelId] = timeSeconds;
  }
  saveProgress(state);
  return state;
}

export function resetProgress() {
  const fresh = structuredClone(DEFAULT_SAVE);
  saveProgress(fresh);
  return fresh;
}

export function updateSoundSettings(partial) {
  const state = loadProgress();
  const updated = { ...state, ...partial };
  saveProgress(updated);
  return updated;
}

export function getTotalBestScore() {
  const state = loadProgress();
  return Object.values(state.bestScores || {}).reduce((sum, val) => sum + (val || 0), 0);
}
