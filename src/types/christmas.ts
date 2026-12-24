export type SceneMode = 'tree' | 'ornaments' | 'merry_christmas';

export type OrnamentKind =
  | 'bauble'
  | 'star'
  | 'bell'
  | 'gift'
  | 'candy'
  | 'snowflake';

export type HandGesture = 'none' | 'fist' | 'open' | 'heart';

export interface LightTheme {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  star: string;
}

export interface SnowConfig {
  speed: number;   // 0.2 to 2.5
  density: number; // 0.1 to 1.0
}

export interface ChristmasSong {
  id: string;
  title: string;
  url: string;
}

export interface PhotoRainConfig {
  sizePx: number;
  radiusPx: number;
}

export interface FallingPhotoItem {
  id: string;
  src: string;
  alt: string;
  objectPosition: string;
  leftPercent: number;
  scaleFactor: number;
  aspectRatio: number;
  durationSec: number;
  delaySec: number;
  swayPx: number;
  rotateStartDeg: number;
  rotateEndDeg: number;
}

export const LIGHT_PRESETS: LightTheme[] = [
  {
    id: 'classic-gold',
    name: 'Vàng Ấm',
    primary: '#34d399',
    secondary: '#fbbf24',
    accent: '#f43f5e',
    star: '#fde047',
  },
  {
    id: 'arctic-ice',
    name: 'Băng Tuyết',
    primary: '#38bdf8',
    secondary: '#e0f2fe',
    accent: '#818cf8',
    star: '#bae6fd',
  },
  {
    id: 'velvet-crimson',
    name: 'Đỏ Nhung',
    primary: '#ef4444',
    secondary: '#f59e0b',
    accent: '#fef3c7',
    star: '#fbbf24',
  },
  {
    id: 'aurora-rose',
    name: 'Cực Quang',
    primary: '#c084fc',
    secondary: '#f472b6',
    accent: '#2dd4bf',
    star: '#fbcfe8',
  },
];
