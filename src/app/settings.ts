export type Preset = 'low' | 'medium' | 'high' | 'ultra';
export type Settings = { preset: Preset; autoRes: boolean; shake: number; hitStop: number; flash: number; numbers: boolean; bars: boolean; /** the presses in a duel are done for you */ auto: boolean; hud: number; hudWidth: number; master: number; effects: number; world: number; music: number; zoom: number; /** how steeply the camera looks down, in degrees */ tilt: number };
export const DEFAULTS: Settings = { preset: 'high', autoRes: true, shake: 1, hitStop: 1, flash: 1, numbers: true, bars: true, auto: false, hud: 1, hudWidth: 1, master: 0.8, effects: 1, world: 0.8, music: 0.8, zoom: 1, tilt: 52 };
const KEY = 'hollow-crown.settings.1';
export function loadSettings(): Settings { try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}'); const o: any = { ...DEFAULTS }; for (const k of Object.keys(DEFAULTS)) if (typeof s[k] === typeof (DEFAULTS as any)[k]) o[k] = s[k]; return o; } catch { return { ...DEFAULTS }; } }
export function saveSettings(s: Settings) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: play on without saving */ } }
