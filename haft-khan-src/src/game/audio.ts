import { loadSaveData, saveUserPrefs } from './storage';
// Procedural Web Audio API SFX synthesizer + On-demand OST Music Manager with smooth crossfade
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

function resolveAudioAsset(relPath: string): string {
  const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
  return `${base.replace(/\/$/, '')}/${relPath.replace(/^\//, '')}`;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted: boolean = loadSaveData().muted;

  // OST background music state
  private bgmMap = new Map<MusicTrackId, HTMLAudioElement>();
  private currentTrack: MusicTrackId | null = null;
  private bgmVolume: number = 0.42;
  private isDucked: boolean = false;
  private tabHidden: boolean = false;
  private unlocked: boolean = false;
  private fadeTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-16, this.ctx.currentTime);
        comp.ratio.setValueAtTime(4, this.ctx.currentTime);
        const master = this.ctx.createGain();
        master.gain.setValueAtTime(0.65, this.ctx.currentTime);
        master.connect(comp);
        comp.connect(this.ctx.destination);
        this.masterGain = master;

        // Pre-build 0.5s white noise buffer for crisp whooshes & impacts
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
    return this.masterGain ?? this.ctx?.destination ?? null;
  }

  private getOrCreateAudio(track: MusicTrackId): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') return null;
    let audio = this.bgmMap.get(track);
    if (!audio) {
      audio = new Audio(resolveAudioAsset(MUSIC_TRACK_FILES[track]));
      audio.loop = true;
      audio.preload = 'none';
      audio.volume = 0;
      this.bgmMap.set(track, audio);
    }
    return audio;
  }

  private targetBgmVolume(): number {
    if (this.muted || this.tabHidden) return 0;
    return this.isDucked ? this.bgmVolume * 0.25 : this.bgmVolume;
  }

  private stopInactiveTracks(keepTrack: MusicTrackId | null): void {
    this.bgmMap.forEach((audio, id) => {
      if (id !== keepTrack) {
        audio.pause();
        audio.volume = 0;
        audio.currentTime = 0;
      }
    });
  }

  private fadeInActiveTrack(fadeMs: number = 500): void {
    if (typeof window === 'undefined' || !this.currentTrack || this.muted || this.tabHidden || !this.unlocked) {
      return;
    }
    const active = this.getOrCreateAudio(this.currentTrack);
    if (!active) return;

    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    this.stopInactiveTracks(this.currentTrack);

    const startVol = active.paused ? 0 : active.volume;
    if (active.paused) {
      active.volume = 0;
      active.play().catch(() => {});
    }

    const steps = 12;
    const stepMs = Math.max(20, Math.floor(fadeMs / steps));
    let step = 0;
    this.fadeTimer = window.setInterval(() => {
      step++;
      const t = Math.min(1, step / steps);
      const target = this.targetBgmVolume();
      active.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * t));
      if (t >= 1) {
        if (this.fadeTimer !== null) {
          window.clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
      }
    }, stepMs);
  }

  public unlockAudio(): void {
    this.unlocked = true;
    this.ensureContext();
    if (!this.muted && !this.tabHidden && this.currentTrack) {
      const active = this.getOrCreateAudio(this.currentTrack);
      if (active && active.paused) {
        this.fadeInActiveTrack(550);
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
    const active = this.bgmMap.get(this.currentTrack);
    if (!active) return;
    if (hidden) {
      active.pause();
    } else if (!this.muted && this.unlocked) {
      this.fadeInActiveTrack(350);
    }
  }

  public setMusicDucked(ducked: boolean): void {
    if (this.isDucked === ducked) return;
    this.isDucked = ducked;
    if (this.currentTrack && !this.muted && !this.tabHidden) {
      const active = this.bgmMap.get(this.currentTrack);
      if (active && !active.paused) {
        active.volume = this.targetBgmVolume();
      }
    }
  }

  public setMusicTrack(track: MusicTrackId, fadeMs: number = 750): void {
    if (typeof window === 'undefined') return;
    if (this.currentTrack === track) {
      if (!this.muted && !this.tabHidden && this.unlocked) {
        const cur = this.getOrCreateAudio(track);
        if (cur && cur.paused) {
          this.fadeInActiveTrack(450);
        }
      }
      return;
    }

    const prevTrack = this.currentTrack;
    const prevAudio = prevTrack ? this.bgmMap.get(prevTrack) ?? null : null;
    this.currentTrack = track;

    // Immediately silence any older lingering tracks
    this.bgmMap.forEach((audio, id) => {
      if (id !== prevTrack && id !== track) {
        audio.pause();
        audio.volume = 0;
        audio.currentTime = 0;
      }
    });

    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    if (this.muted || this.tabHidden || !this.unlocked) {
      if (prevAudio) {
        prevAudio.pause();
        prevAudio.volume = 0;
        prevAudio.currentTime = 0;
      }
      return;
    }

    const nextAudio = this.getOrCreateAudio(track);
    if (!nextAudio) return;

    nextAudio.volume = 0;
    nextAudio.play().catch(() => {});

    const steps = 15;
    const stepMs = Math.max(20, Math.floor(fadeMs / steps));
    const prevStartVol = prevAudio && !prevAudio.paused ? prevAudio.volume : 0;
    let step = 0;

    this.fadeTimer = window.setInterval(() => {
      step++;
      const t = Math.min(1, step / steps);
      const target = this.targetBgmVolume();

      if (prevAudio && prevAudio !== nextAudio) {
        prevAudio.volume = Math.max(0, prevStartVol * (1 - t));
      }
      if (!nextAudio.paused) {
        nextAudio.volume = Math.max(0, Math.min(1, target * t));
      }

      if (t >= 1) {
        this.stopInactiveTracks(this.currentTrack);
        if (this.fadeTimer !== null) {
          window.clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
      }
    }, stepMs);
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.fadeTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.muted) {
      this.bgmMap.forEach((audio) => {
        audio.pause();
        audio.volume = 0;
      });
    } else {
      this.unlocked = true;
      this.ensureContext();
      if (!this.tabHidden && this.currentTrack) {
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
    if (this.fadeTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    this.bgmMap.forEach((audio) => {
      audio.pause();
      audio.volume = 0;
    });
  }

  private pitchJitter(baseFreq: number): number {
    return baseFreq * (0.95 + Math.random() * 0.1);
  }

  private playFilteredNoise(duration: number, filterFreq: number, q: number, peakGain: number, type: BiquadFilterType = 'bandpass'): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.out) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.out);
    src.start(now);
    src.stop(now + duration + 0.01);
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

  public playLand(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.pitchJitter(105), now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.065);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.out);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playSwing(): void {
    // Crisp air whoosh instead of harsh sawtooth buzz
    this.playFilteredNoise(0.11, this.pitchJitter(680), 1.4, 0.18, 'bandpass');
  }

  public playHeavyHit(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    // Deep warm thud + short crunch
    this.playFilteredNoise(0.08, 420, 0.8, 0.22, 'lowpass');
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(this.pitchJitter(135), now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.out);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playShieldClang(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    [520, 790].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(this.pitchJitter(freq), now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.14);
      gain.gain.setValueAtTime(idx === 0 ? 0.15 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.out!);
      osc.start(now);
      osc.stop(now + 0.16);
    });
  }

  public playShieldBreak(): void {
    this.playFilteredNoise(0.18, 900, 1.0, 0.24, 'bandpass');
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
      filter.frequency.setValueAtTime(1400, now);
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
    this.playFilteredNoise(0.12, 320, 0.9, 0.22, 'lowpass');
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.18);
    gain.gain.setValueAtTime(0.24, now);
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

  public playBossTelegraph(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(146.83, now);
    osc.frequency.exponentialRampToValueAtTime(220.0, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.out);
    osc.start(now);
    osc.stop(now + 0.25);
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
