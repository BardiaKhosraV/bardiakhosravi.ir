export interface HaftKhanSaveData {
  version: 1;
  highestKhan: number; // 0 (Zabol prologue) through 7 (White Demon)
  lastKhan: number;
  bestScore: number;
  muted: boolean;
  hapticsEnabled: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number;   // 0..1
  updatedAt: number;
}

const STORAGE_KEY = 'haft_khan_save_v1';

const DEFAULT_SAVE: HaftKhanSaveData = {
  version: 1,
  highestKhan: 0,
  lastKhan: 0,
  bestScore: 0,
  muted: false,
  hapticsEnabled: true,
  musicVolume: 0.7,
  sfxVolume: 0.85,
  updatedAt: 0,
};

function clampKhan(khan: number): number {
  if (!Number.isFinite(khan)) return 0;
  return Math.max(0, Math.min(7, Math.floor(khan)));
}

function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.floor(score));
}

function clampVolume(vol: unknown, fallback: number): number {
  if (typeof vol !== 'number' || !Number.isFinite(vol)) return fallback;
  return Math.max(0, Math.min(1, Math.round(vol * 100) / 100));
}

export function loadSaveData(): HaftKhanSaveData {
  if (typeof window === 'undefined') return { ...DEFAULT_SAVE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<HaftKhanSaveData>;
    const highestKhan = clampKhan(parsed.highestKhan ?? 0);
    const lastKhan = Math.min(highestKhan, clampKhan(parsed.lastKhan ?? highestKhan));
    return {
      version: 1,
      highestKhan,
      lastKhan,
      bestScore: clampScore(parsed.bestScore ?? 0),
      muted: Boolean(parsed.muted),
      hapticsEnabled: parsed.hapticsEnabled ?? true,
      musicVolume: clampVolume(parsed.musicVolume, DEFAULT_SAVE.musicVolume),
      sfxVolume: clampVolume(parsed.sfxVolume, DEFAULT_SAVE.sfxVolume),
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

function writeSaveData(data: HaftKhanSaveData): HaftKhanSaveData {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }
  return data;
}

export function saveKhanProgress(
  currentKhan: number,
  highestReached: number,
  bestScore: number
): HaftKhanSaveData {
  const current = loadSaveData();
  const nextCurrent = clampKhan(currentKhan);
  const nextHighest = Math.max(current.highestKhan, nextCurrent, clampKhan(highestReached));
  const nextBestScore = Math.max(current.bestScore, clampScore(bestScore));
  if (
    current.lastKhan === nextCurrent &&
    current.highestKhan === nextHighest &&
    current.bestScore === nextBestScore &&
    current.updatedAt > 0
  ) {
    return current;
  }
  return writeSaveData({
    ...current,
    lastKhan: nextCurrent,
    highestKhan: nextHighest,
    bestScore: nextBestScore,
    updatedAt: Date.now(),
  });
}

export function saveUserPrefs(
  prefs: Partial<Pick<HaftKhanSaveData, 'muted' | 'hapticsEnabled' | 'musicVolume' | 'sfxVolume'>>
): HaftKhanSaveData {
  const current = loadSaveData();
  return writeSaveData({
    ...current,
    ...prefs,
    musicVolume:
      prefs.musicVolume !== undefined
        ? clampVolume(prefs.musicVolume, current.musicVolume)
        : current.musicVolume,
    sfxVolume:
      prefs.sfxVolume !== undefined
        ? clampVolume(prefs.sfxVolume, current.sfxVolume)
        : current.sfxVolume,
    updatedAt: Date.now(),
  });
}
