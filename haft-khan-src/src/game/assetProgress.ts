export interface AssetLoadProgress {
  loaded: number;
  total: number;
  ready: boolean;
}

type ProgressListener = (progress: AssetLoadProgress) => void;

const trackedUrls = new Set<string>();
const settledUrls = new Set<string>();
const listeners = new Set<ProgressListener>();

function emit(): void {
  const snapshot = getAssetLoadProgress();
  listeners.forEach((fn) => fn(snapshot));
}

export function registerTrackedAsset(url: string): void {
  if (!trackedUrls.has(url)) {
    trackedUrls.add(url);
    emit();
  }
}

export function markTrackedAssetSettled(url: string): void {
  trackedUrls.add(url);
  if (!settledUrls.has(url)) {
    settledUrls.add(url);
    emit();
  }
}

export function getAssetLoadProgress(): AssetLoadProgress {
  const total = trackedUrls.size;
  const loaded = settledUrls.size;
  return {
    loaded,
    total,
    ready: total > 0 && loaded >= total,
  };
}

export function subscribeAssetProgress(listener: ProgressListener): () => void {
  listeners.add(listener);
  listener(getAssetLoadProgress());
  return () => {
    listeners.delete(listener);
  };
}
