import { loadSaveData, saveUserPrefs } from './storage';

// Procedural Web Audio API SFX synthesizer + iOS-safe GainNode OST Music Manager with prefetching
export type MusicTrackId =
  | 'menu'
  | 'interlude-dashti'
  | 'khan-1'
  | 'khan-2'
  | 'khan-3'
  | 'khan-4'
  | 'khan-5'
  | 'khan-6'
  | 'khan-7-preboss'
  | 'khan-7-boss';

const MUSIC_TRACK_FILES: Record<MusicTrackId, string> = {
  menu: 'audio/menu.mp3',
  'interlude-dashti': 'audio/interlude-dashti.mp3',
  'khan-1': 'audio/khan-1.mp3',
  'khan-2': 'audio/khan-2.mp3',
  'khan-3': 'audio/khan-3.mp3',
  'khan-4': 'audio/khan-4.mp3',
  'khan-5': 'audio/khan-5.mp3',
  'khan-6': 'audio/khan-6.mp3',
  'khan-7-preboss': 'audio/khan-7-preboss.mp3',
  'khan-7-boss': 'audio/khan-7-boss.mp3',
};

const NEXT_TRACK_PREFETCH: Partial<Record<MusicTrackId, MusicTrackId[]>> = {
  menu: ['interlude-dashti'],
  'interlude-dashti': ['khan-1', 'khan-2'],
  'khan-1': ['khan-2'],
  'khan-2': ['interlude-dashti', 'khan-3'],
  'khan-3': ['khan-4'],
  'khan-4': ['khan-5'],
  'khan-5': ['khan-6'],
  'khan-6': ['khan-7-preboss'],
  'khan-7-preboss': ['khan-7-boss'],
};

const MAX_BGM_GAIN = 0.56;
const MAX_SFX_GAIN = 0.78;

function resolveAudioAsset(relPath: string): string {
  const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
  return `${base.replace(/\/$/, '')}/${relPath.replace(/^\//, '')}`;
}

interface BgmChannel {
  audio: HTMLAudioElement;
  source: MediaElementAudioSourceNode | null;
  gain: GainNode | null;
  webAudioFailed: boolean;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxMasterGain: GainNode | null = null;
  private bgmMasterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  public muted: boolean;
  private musicVolume: number; // 0..1 user preference
  private sfxVolume: number;   // 0..1 user preference

  // OST background music state
  private bgmChannels = new Map<MusicTrackId, BgmChannel>();
  private prefetchedTracks = new Set<MusicTrackId>();
  private currentTrack: MusicTrackId | null = null;
  private isDucked: boolean = false;
  private tabHidden: boolean = false;
  private unlocked: boolean = false;

  // Fallback interval / cleanup timers
  private fadeTimer: number | null = null;
  private stopTimers = new Map<MusicTrackId, number>();
  private prefetchTimer: number | null = null;
  private lastDialogueTickAt: number = 0;

  constructor() {
    const saved = loadSaveData();
    this.muted = saved.muted;
    this.musicVolume = saved.musicVolume;
    this.sfxVolume = saved.sfxVolume;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setMusicVolume(vol: number): number {
    const clamped = Math.max(0, Math.min(1, Math.round(vol * 100) / 100));
    this.musicVolume = clamped;
    saveUserPrefs({ musicVolume: clamped });
    this.applyMasterGains(0.08);

    if (clamped <= 0) {
      this.pauseAllBgm();
    } else if (!this.muted && !this.tabHidden && this.unlocked && this.currentTrack) {
      const ch = this.getOrCreateChannel(this.currentTrack);
      if (ch && ch.audio.paused) {
        this.fadeInActiveTrack(320);
      }
    }
    return this.musicVolume;
  }

  public setSfxVolume(vol: number): number {
    const clamped = Math.max(0, Math.min(1, Math.round(vol * 100) / 100));
    this.sfxVolume = clamped;
    saveUserPrefs({ sfxVolume: clamped });
    this.applyMasterGains(0.05);
    if (clamped > 0 && !this.muted) {
      this.playUiClick();
    }
    return this.sfxVolume;
  }

  private ensureContext(allowWhenMuted: boolean = false): AudioContext | null {
    if (!allowWhenMuted && this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();

        // SFX bus with gentle dynamics compressor for punchy combat hits
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-16, this.ctx.currentTime);
        comp.ratio.setValueAtTime(4, this.ctx.currentTime);

        const sfxMaster = this.ctx.createGain();
        sfxMaster.gain.setValueAtTime(this.effectiveSfxGain(), this.ctx.currentTime);
        sfxMaster.connect(comp);
        comp.connect(this.ctx.destination);
        this.sfxMasterGain = sfxMaster;

        // Dedicated BGM master bus (enables smooth iOS Safari volume, ducking & crossfades)
        const bgmMaster = this.ctx.createGain();
        bgmMaster.gain.setValueAtTime(this.effectiveBgmMasterGain(), this.ctx.currentTime);
        bgmMaster.connect(this.ctx.destination);
        this.bgmMasterGain = bgmMaster;

        // Pre-build 0.5s white noise buffer for crisp whooshes, dodge & impacts
        const sampleRate = this.ctx.sampleRate;
        const buf = this.ctx.createBuffer(1, Math.floor(sampleRate * 0.5), sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private get out(): AudioNode | null {
    if (this.sfxVolume <= 0) return null;
    return this.sfxMasterGain ?? this.ctx?.destination ?? null;
  }

  private effectiveSfxGain(): number {
    if (this.muted) return 0;
    return MAX_SFX_GAIN * this.sfxVolume;
  }

  private effectiveBgmMasterGain(): number {
    if (this.muted || this.tabHidden || this.musicVolume <= 0) return 0;
    const duckFactor = this.isDucked ? 0.26 : 1;
    return MAX_BGM_GAIN * this.musicVolume * duckFactor;
  }

  private applyMasterGains(rampSec: number = 0.12): void {
    const ctx = this.ctx;
    if (ctx && this.sfxMasterGain) {
      const now = ctx.currentTime;
      const targetSfx = this.effectiveSfxGain();
      this.sfxMasterGain.gain.cancelScheduledValues(now);
      this.sfxMasterGain.gain.setValueAtTime(this.sfxMasterGain.gain.value, now);
      this.sfxMasterGain.gain.linearRampToValueAtTime(targetSfx, now + rampSec);
    }

    const targetBgm = this.effectiveBgmMasterGain();
    if (ctx && this.bgmMasterGain) {
      const now = ctx.currentTime;
      this.bgmMasterGain.gain.cancelScheduledValues(now);
      this.bgmMasterGain.gain.setValueAtTime(this.bgmMasterGain.gain.value, now);
      this.bgmMasterGain.gain.linearRampToValueAtTime(targetBgm, now + rampSec);
    }

    // Also update any fallback HTMLAudioElement channel not routed through Web Audio
    if (this.currentTrack) {
      const ch = this.bgmChannels.get(this.currentTrack);
      if (ch && !ch.gain && !ch.audio.paused) {
        ch.audio.volume = Math.max(0, Math.min(1, targetBgm));
      }
    }
  }

  private getOrCreateChannel(track: MusicTrackId): BgmChannel | null {
    if (typeof Audio === 'undefined') return null;
    let ch = this.bgmChannels.get(track);
    if (!ch) {
      const audio = new Audio(resolveAudioAsset(MUSIC_TRACK_FILES[track]));
      audio.loop = true;
      audio.preload = 'none';
      audio.volume = 1;
      ch = { audio, source: null, gain: null, webAudioFailed: false };
      this.bgmChannels.set(track, ch);
    }
    return ch;
  }

  private ensureWebAudioGraph(ch: BgmChannel): GainNode | null {
    if (ch.gain) return ch.gain;
    if (ch.webAudioFailed) return null;
    const ctx = this.ensureContext(true);
    if (!ctx || !this.bgmMasterGain || typeof ctx.createMediaElementSource !== 'function') {
      return null;
    }
    try {
      const src = ctx.createMediaElementSource(ch.audio);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      src.connect(gain);
      gain.connect(this.bgmMasterGain);
      ch.source = src;
      ch.gain = gain;
      ch.audio.volume = 1;
      return gain;
    } catch {
      ch.webAudioFailed = true;
      return null;
    }
  }

  private clearStopTimer(track: MusicTrackId): void {
    const t = this.stopTimers.get(track);
    if (t !== undefined && typeof window !== 'undefined') {
      window.clearTimeout(t);
      this.stopTimers.delete(track);
    }
  }

  private pauseAllBgm(): void {
    if (this.fadeTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    this.bgmChannels.forEach((ch, id) => {
      this.clearStopTimer(id);
      ch.audio.pause();
      if (ch.gain && this.ctx) {
        const now = this.ctx.currentTime;
        ch.gain.gain.cancelScheduledValues(now);
        ch.gain.gain.setValueAtTime(0, now);
      } else {
        ch.audio.volume = 0;
      }
    });
  }

  private stopInactiveTracks(keepTrack: MusicTrackId | null): void {
    this.bgmChannels.forEach((ch, id) => {
      if (id !== keepTrack) {
        this.clearStopTimer(id);
        ch.audio.pause();
        ch.audio.currentTime = 0;
        if (ch.gain && this.ctx) {
          const now = this.ctx.currentTime;
          ch.gain.gain.cancelScheduledValues(now);
          ch.gain.gain.setValueAtTime(0, now);
        } else {
          ch.audio.volume = 0;
        }
      }
    });
  }

  public prefetchTrack(track: MusicTrackId): void {
    if (typeof window === 'undefined' || this.muted || this.musicVolume <= 0) return;
    if (this.prefetchedTracks.has(track)) return;
    this.prefetchedTracks.add(track);
    const ch = this.getOrCreateChannel(track);
    if (!ch) return;
    if (ch.audio.preload !== 'auto') {
      ch.audio.preload = 'auto';
      try {
        ch.audio.load();
      } catch {
        // Ignore network/browser preload restrictions
      }
    }
  }

  private scheduleNextPrefetch(track: MusicTrackId): void {
    if (typeof window === 'undefined') return;
    if (this.prefetchTimer !== null) {
      window.clearTimeout(this.prefetchTimer);
      this.prefetchTimer = null;
    }
    const upcoming = NEXT_TRACK_PREFETCH[track];
    if (!upcoming || upcoming.length === 0) return;
    this.prefetchTimer = window.setTimeout(() => {
      this.prefetchTimer = null;
      if (this.muted || this.tabHidden || this.musicVolume <= 0) return;
      upcoming.forEach((nextId) => this.prefetchTrack(nextId));
    }, 1200);
  }

  private fadeInActiveTrack(fadeMs: number = 500): void {
    if (
      typeof window === 'undefined' ||
      !this.currentTrack ||
      this.muted ||
      this.tabHidden ||
      !this.unlocked ||
      this.musicVolume <= 0
    ) {
      return;
    }
    const track = this.currentTrack;
    const ch = this.getOrCreateChannel(track);
    if (!ch) return;

    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    this.clearStopTimer(track);
    this.stopInactiveTracks(track);
    this.applyMasterGains(0.05);

    const gainNode = this.ensureWebAudioGraph(ch);
    if (gainNode && this.ctx) {
      const now = this.ctx.currentTime;
      const startVal = ch.audio.paused ? 0 : gainNode.gain.value;
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setValueAtTime(startVal, now);
      gainNode.gain.linearRampToValueAtTime(1, now + fadeMs / 1000);
      if (ch.audio.paused) {
        ch.audio.play().catch(() => {});
      }
      this.scheduleNextPrefetch(track);
      return;
    }

    // Fallback HTMLAudioElement volume ramp
    const startVol = ch.audio.paused ? 0 : ch.audio.volume;
    if (ch.audio.paused) {
      ch.audio.volume = 0;
      ch.audio.play().catch(() => {});
    }
    const steps = 12;
    const stepMs = Math.max(20, Math.floor(fadeMs / steps));
    let step = 0;
    this.fadeTimer = window.setInterval(() => {
      step++;
      const t = Math.min(1, step / steps);
      const target = this.effectiveBgmMasterGain();
      ch.audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * t));
      if (t >= 1 && this.fadeTimer !== null) {
        window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, stepMs);
    this.scheduleNextPrefetch(track);
  }

  public unlockAudio(): void {
    this.unlocked = true;
    this.ensureContext(true);
    this.applyMasterGains(0.04);
    if (!this.muted && !this.tabHidden && this.musicVolume > 0 && this.currentTrack) {
      const ch = this.getOrCreateChannel(this.currentTrack);
      if (ch && ch.audio.paused) {
        this.fadeInActiveTrack(500);
      }
    }
  }

  public setTabHidden(hidden: boolean): void {
    this.tabHidden = hidden;
    if (this.fadeTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (!this.currentTrack) return;
    const ch = this.bgmChannels.get(this.currentTrack);
    if (!ch) return;
    if (hidden) {
      this.applyMasterGains(0.05);
      ch.audio.pause();
    } else if (!this.muted && this.unlocked && this.musicVolume > 0) {
      this.fadeInActiveTrack(350);
    }
  }

  public setMusicDucked(ducked: boolean): void {
    if (this.isDucked === ducked) return;
    this.isDucked = ducked;
    this.applyMasterGains(0.22);
  }

  public setMusicTrack(track: MusicTrackId, fadeMs: number = 750): void {
    if (typeof window === 'undefined') return;
    if (this.currentTrack === track) {
      if (!this.muted && !this.tabHidden && this.unlocked && this.musicVolume > 0) {
        const cur = this.getOrCreateChannel(track);
        if (cur && cur.audio.paused) {
          this.fadeInActiveTrack(420);
        }
      }
      return;
    }

    const prevTrack = this.currentTrack;
    const prevCh = prevTrack ? this.bgmChannels.get(prevTrack) ?? null : null;
    this.currentTrack = track;

    // Immediately silence any older lingering tracks
    this.bgmChannels.forEach((ch, id) => {
      if (id !== prevTrack && id !== track) {
        this.clearStopTimer(id);
        ch.audio.pause();
        ch.audio.currentTime = 0;
        if (ch.gain && this.ctx) {
          const now = this.ctx.currentTime;
          ch.gain.gain.cancelScheduledValues(now);
          ch.gain.gain.setValueAtTime(0, now);
        } else {
          ch.audio.volume = 0;
        }
      }
    });

    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    if (this.muted || this.tabHidden || !this.unlocked || this.musicVolume <= 0) {
      if (prevCh && prevTrack) {
        this.clearStopTimer(prevTrack);
        prevCh.audio.pause();
        prevCh.audio.currentTime = 0;
        if (prevCh.gain && this.ctx) {
          prevCh.gain.gain.setValueAtTime(0, this.ctx.currentTime);
        } else {
          prevCh.audio.volume = 0;
        }
      }
      return;
    }

    const nextCh = this.getOrCreateChannel(track);
    if (!nextCh) return;
    this.clearStopTimer(track);
    this.applyMasterGains(0.05);

    const nextGain = this.ensureWebAudioGraph(nextCh);
    if (nextGain && this.ctx) {
      const now = this.ctx.currentTime;
      const fadeSec = Math.max(0.12, fadeMs / 1000);

      nextGain.gain.cancelScheduledValues(now);
      nextGain.gain.setValueAtTime(nextCh.audio.paused ? 0 : nextGain.gain.value, now);
      nextGain.gain.linearRampToValueAtTime(1, now + fadeSec);
      if (nextCh.audio.paused) {
        nextCh.audio.play().catch(() => {});
      }

      if (prevCh && prevTrack && prevCh !== nextCh) {
        if (prevCh.gain) {
          prevCh.gain.gain.cancelScheduledValues(now);
          prevCh.gain.gain.setValueAtTime(prevCh.gain.gain.value, now);
          prevCh.gain.gain.linearRampToValueAtTime(0, now + fadeSec);
        } else {
          prevCh.audio.volume = 0;
        }
        const capturedPrevTrack = prevTrack;
        const capturedPrevCh = prevCh;
        const stopId = window.setTimeout(() => {
          this.stopTimers.delete(capturedPrevTrack);
          if (this.currentTrack !== capturedPrevTrack) {
            capturedPrevCh.audio.pause();
            capturedPrevCh.audio.currentTime = 0;
          }
        }, fadeMs + 80);
        this.stopTimers.set(prevTrack, stopId);
      }

      this.scheduleNextPrefetch(track);
      return;
    }

    // Fallback timer-based crossfade
    nextCh.audio.volume = 0;
    nextCh.audio.play().catch(() => {});

    const steps = 15;
    const stepMs = Math.max(20, Math.floor(fadeMs / steps));
    const prevStartVol = prevCh && !prevCh.audio.paused ? prevCh.audio.volume : 0;
    let step = 0;

    this.fadeTimer = window.setInterval(() => {
      step++;
      const t = Math.min(1, step / steps);
      const target = this.effectiveBgmMasterGain();

      if (prevCh && prevCh !== nextCh) {
        prevCh.audio.volume = Math.max(0, prevStartVol * (1 - t));
      }
      if (!nextCh.audio.paused) {
        nextCh.audio.volume = Math.max(0, Math.min(1, target * t));
      }

      if (t >= 1) {
        this.stopInactiveTracks(this.currentTrack);
        if (this.fadeTimer !== null) {
          window.clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
      }
    }, stepMs);
    this.scheduleNextPrefetch(track);
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.applyMasterGains(0.06);
    if (this.muted) {
      this.pauseAllBgm();
    } else {
      this.unlocked = true;
      this.ensureContext(true);
      this.applyMasterGains(0.06);
      if (!this.tabHidden && this.musicVolume > 0 && this.currentTrack) {
        this.fadeInActiveTrack(350);
      }
    }
    saveUserPrefs({ muted: this.muted });
    return this.muted;
  }

  public startAmbient(): void {
    this.unlockAudio();
  }

  public stopAmbient(): void {
    if (this.prefetchTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.prefetchTimer);
      this.prefetchTimer = null;
    }
    this.pauseAllBgm();
  }

  private pitchJitter(baseFreq: number): number {
    return baseFreq * (0.95 + Math.random() * 0.1);
  }

  private playFilteredNoise(
    duration: number,
    filterFreq: number,
    q: number,
    peakGain: number,
    type: BiquadFilterType = 'bandpass',
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.out) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterFreq, now);
    if (endFreq !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(0.014, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.out);
    src.start(now);
    src.stop(now + duration + 0.015);
  }

  public playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.pitchJitter(170), now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.out);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playDodge(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    // Sweeping air whoosh + low cloak snap
    this.playFilteredNoise(0.14, this.pitchJitter(460), 1.6, 0.22, 'bandpass', 1480);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(this.pitchJitter(190), now);
    osc.frequency.exponentialRampToValueAtTime(76, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(this.out);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playLand(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.pitchJitter(105), now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.068);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.072);
    osc.connect(gain);
    gain.connect(this.out);
    osc.start(now);
    osc.stop(now + 0.078);
  }

  public playSwing(): void {
    // Crisp Gorz air cleave whoosh
    this.playFilteredNoise(0.12, this.pitchJitter(760), 1.3, 0.19, 'bandpass', 360);
  }

  public playHeavyHit(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;

    // Layer 1: Impact crunch noise
    this.playFilteredNoise(0.09, 520, 0.85, 0.24, 'lowpass', 180);

    // Layer 2: Deep sub-bass punch
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(this.pitchJitter(112), now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.15);
    subGain.gain.setValueAtTime(0.32, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    sub.connect(subGain);
    subGain.connect(this.out);
    sub.start(now);
    sub.stop(now + 0.17);

    // Layer 3: Subtle forged-bronze Gorz metallic overtone ring
    const ring = ctx.createOscillator();
    const ringGain = ctx.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(this.pitchJitter(468), now);
    ring.frequency.exponentialRampToValueAtTime(392, now + 0.11);
    ringGain.gain.setValueAtTime(0.085, now);
    ringGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    ring.connect(ringGain);
    ringGain.connect(this.out);
    ring.start(now);
    ring.stop(now + 0.13);
  }

  public playShieldClang(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    [520, 790, 1185].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(this.pitchJitter(freq), now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.15);
      gain.gain.setValueAtTime(idx === 0 ? 0.15 : idx === 1 ? 0.08 : 0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.out!);
      osc.start(now);
      osc.stop(now + 0.17);
    });
  }

  public playShieldBreak(): void {
    this.playFilteredNoise(0.2, 980, 1.0, 0.25, 'bandpass', 280);
    this.playHeavyHit();
  }

  public playMythicSkill(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    // Warm plucked Setar/Tanbur Chahargah tetrachord: D4, Eb4, F#4, G4, A4
    const notes = [293.66, 311.13, 369.99, 392.0, 440.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, now);
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.out!);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  public playPlayerHurt(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    this.playFilteredNoise(0.13, 340, 0.9, 0.22, 'lowpass');
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.18);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(this.out);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    [440.0, 554.37, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.out!);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playRelicForge(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    // Simorgh anvil spark + celestial Persian fifth/octave chime
    this.playFilteredNoise(0.14, 1800, 1.8, 0.12, 'bandpass', 3200);
    [587.33, 880.0, 1174.66, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13 - i * 0.015, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.out!);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playBossTelegraph(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    // Two-voice Persian Karna war-horn swell through warm lowpass filter
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(920, now + 0.24);
    filter.connect(this.out);

    [110.0, 164.81].forEach((baseFreq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.26);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.1 : 0.11, now + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(now);
      osc.stop(now + 0.31);
    });
  }

  public playDialogueTick(isBoss: boolean = false): void {
    if (this.muted || this.sfxVolume <= 0) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastDialogueTickAt < 68) return;
    this.lastDialogueTickAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.out || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    // Whisper-quiet warm parchment / reed-pen pulse (lowpassed so it never feels sharp or fatiguing)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isBoss ? 480 : 920, now);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isBoss ? 'triangle' : 'sine';
    const base = isBoss ? 215 : 520;
    const jittered = base * (0.94 + Math.random() * 0.12);
    osc.frequency.setValueAtTime(jittered, now);
    osc.frequency.exponentialRampToValueAtTime(jittered * 0.82, now + 0.028);

    const peak = isBoss ? 0.018 : 0.014;
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.032);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.out);
    osc.start(now);
    osc.stop(now + 0.036);
  }

  public playUiClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.03);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
    osc.connect(gain);
    gain.connect(this.out);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playFanfare(victory: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    const melody = victory
      ? [293.66, 369.99, 440.0, 587.33]
      : [293.66, 261.63, 233.08, 196.0];
    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(this.out!);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }
}

export const soundEngine = new SoundEngine();
