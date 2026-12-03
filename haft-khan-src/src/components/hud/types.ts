export type UiLang = 'fa' | 'en';
export type TouchAction = 'left' | 'right' | 'jump' | 'attack' | 'mythic' | 'dodge' | 'flask';

export interface ViewportInfo {
  isTouch: boolean;
  isPortrait: boolean;
  isShort: boolean;
  isNarrow: boolean;
}
