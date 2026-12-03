import { BossId } from '../../game/types';

export type SpeakerTone = 'hero' | 'narrator' | 'boss';

export function resolveUiAsset(relativePath: string): string {
  const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
  return `${base.replace(/\/$/, '')}/assets/ui/${relativePath.replace(/^\//, '')}`;
}

const SPEAKER_PORTRAIT_MAP: Record<string, string> = {
  Rostam: 'portraits/rostam.webp',
  Rakhsh: 'portraits/rakhsh.webp',
  'Zal-e Zar': 'portraits/zal.webp',
  Rudabeh: 'portraits/rudabeh.webp',
  Narrator: 'portraits/ferdowsi.webp',
  'Shir-e Jiyan': 'portraits/shir_e_jiyan.webp',
  'Div-e Sarab': 'portraits/div_e_sarab.webp',
  Azhdaha: 'portraits/azhdaha.webp',
  'Zan-e Jadugar': 'portraits/zan_e_jadugar.webp',
  'Marzban Olad': 'portraits/marzban_olad.webp',
  'Arzhang Div': 'portraits/arzhang_div.webp',
  'Div-e Sepid': 'portraits/div_e_sepid.webp',
};

const BOSS_ID_PORTRAIT_MAP: Record<BossId, string> = {
  shir_e_jiyan: 'portraits/shir_e_jiyan.webp',
  div_e_sarab: 'portraits/div_e_sarab.webp',
  azhdaha: 'portraits/azhdaha.webp',
  jadugar: 'portraits/zan_e_jadugar.webp',
  olad: 'portraits/marzban_olad.webp',
  arzhang: 'portraits/arzhang_div.webp',
  div_e_sepid: 'portraits/div_e_sepid.webp',
};

export function resolveSpeakerPortrait(
  speaker: string,
  playableHero?: 'rostam' | 'rakhsh'
): string | null {
  if (speaker === 'Narrator' && playableHero === 'rakhsh') {
    // Keep Ferdowsi for narration, Rakhsh explicitly if speaker is Rakhsh
    return resolveUiAsset(SPEAKER_PORTRAIT_MAP.Narrator);
  }
  const rel = SPEAKER_PORTRAIT_MAP[speaker];
  return rel ? resolveUiAsset(rel) : null;
}

export function resolveBossPortrait(bossId: BossId): string {
  const rel = BOSS_ID_PORTRAIT_MAP[bossId] || 'portraits/div_e_sepid.webp';
  return resolveUiAsset(rel);
}

export function getSpeakerTone(speaker: string, isRostam: boolean): SpeakerTone {
  if (speaker === 'Narrator') return 'narrator';
  if (isRostam || speaker === 'Rostam' || speaker === 'Rakhsh' || speaker === 'Zal-e Zar' || speaker === 'Rudabeh') {
    return 'hero';
  }
  return 'boss';
}

export function getSpeakerFallbackGlyph(speaker: string, persianSpeaker: string, isFa: boolean): string {
  const label = (isFa ? persianSpeaker : speaker).trim();
  return label ? label[0] : '❖';
}
