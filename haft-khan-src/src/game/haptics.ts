import { loadSaveData, saveUserPrefs } from './storage';

export type HapticEvent =
  | 'hitLight'
  | 'hitHeavy'
  | 'dodge'
  | 'damageTaken'
  | 'heal'
  | 'bossPhase'
  | 'khanClear';

const PATTERNS: Record<HapticEvent, number | number[]> = {
  hitLight: 10,
  hitHeavy: 22,
  dodge: 12,
  damageTaken: [20, 28, 24],
  heal: [10, 18, 12],
  bossPhase: [18, 28, 32],
  khanClear: [14, 24, 14, 24, 28],
};

class HapticsEngine {
  private enabled: boolean = loadSaveData().hapticsEnabled;
  private lastPulseAt: number = 0;
  private readonly cooldownMs: number = 45;

  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): boolean {
    this.enabled = next;
    saveUserPrefs({ hapticsEnabled: next });
    if (next) this.trigger('hitLight');
    return this.enabled;
  }

  public toggle(): boolean {
    return this.setEnabled(!this.enabled);
  }

  public trigger(event: HapticEvent): void {
    if (!this.enabled || !this.isSupported()) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastPulseAt < this.cooldownMs && event === 'hitLight') return;
    this.lastPulseAt = now;
    try {
      navigator.vibrate(PATTERNS[event]);
    } catch {
      // Ignore blocked vibration before first user gesture
    }
  }
}

export const hapticsEngine = new HapticsEngine();
