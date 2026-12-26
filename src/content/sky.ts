/** How the light changes over a day. Between two rows everything glides. Sky colours are light, not paint: 1 is bright white. */
type RGB = readonly [number, number, number];
export type Sky = {
  /** sun or moon, and how strong */ sun: string; sunK: number; /** light from the open sky, from the ground, and a weak lamp behind the camera */ sky: string; skyK: number; earth: string; fill: string; fillK: number;
  /** haze, and haze towards the sun */ fog: string; glow: string; /** the painted sky: at the horizon, above it, overhead */ hor: RGB; mid: RGB; top: RGB; /** what the sun's disc and bright edges take */ disc: string; discK: number;
  /** the mirrored sky on dull things, shadows of clouds, how lit lamps are, and what water, steel and clouds keep of their colour */ env: number; cloud: number; night: number; dim: RGB;
};
const DAY: Sky = { sun: '#ffd49a', sunK: 5.2, sky: '#a9cbff', skyK: 1.15, earth: '#8f8c4e', fill: '#dfe8ff', fillK: 0.95, fog: '#b4cdea', glow: '#ffe2b4', hor: [0.98, 0.86, 0.68], mid: [0.36, 0.58, 0.88], top: [0.09, 0.26, 0.66], disc: '#ffd8a2', discK: 1, env: 0.32, cloud: 0.36, night: 0, dim: [1, 1, 1] };
const EVENING: Sky = { ...DAY, sun: '#ffae62', sunK: 5.6, sky: '#c3b2d8', skyK: 1.05, fill: '#ffd9b8', fillK: 1.1, fog: '#d9b3a4', glow: '#ffbe7a', hor: [1.35, 0.74, 0.36], mid: [0.62, 0.5, 0.66], top: [0.16, 0.24, 0.5], disc: '#ffb469' };
const NIGHT: Sky = { sun: '#b0c4ff', sunK: 2.1, sky: '#6a86dc', skyK: 1.2, earth: '#33405e', fill: '#8aa4ff', fillK: 0.42, fog: '#263c6e', glow: '#5674b8', hor: [0.16, 0.25, 0.5], mid: [0.05, 0.1, 0.27], top: [0.012, 0.03, 0.11], disc: '#c8d8ff', discK: 0.36, env: 0.1, cloud: 0.3, night: 1, dim: [0.15, 0.21, 0.42] };
/** [hour, light]. The sun is out at the first `swap` and the moon at the second: there nobody sees the shadows change sides */
export const SKIES: readonly (readonly [number, Sky])[] = [
  [0, NIGHT], [4.2, NIGHT],
  [5, { ...NIGHT, sun: '#ff9a6a', sunK: 0, sky: '#8f9bdc', skyK: 1.2, earth: '#4c4c60', fill: '#c0b4e8', fillK: 0.6, fog: '#7f86b4', glow: '#c89aa4', hor: [0.72, 0.46, 0.42], mid: [0.22, 0.28, 0.52], top: [0.05, 0.1, 0.3], disc: '#ff9a6a', discK: 0.2, env: 0.18, cloud: 0.1, night: 0.7, dim: [0.5, 0.5, 0.66] }],
  [6.1, { ...EVENING, sun: '#ffab72', sunK: 4.1, sky: '#b9b6ea', skyK: 1.3, fill: '#ffd2c4', fillK: 0.95, fog: '#d3b2b8', glow: '#ffb98a', hor: [1.3, 0.72, 0.46], mid: [0.55, 0.52, 0.78], disc: '#ffa865', cloud: 0.2, night: 0.1, dim: [0.98, 0.86, 0.84] }],
  [7.6, { ...DAY, sun: '#ffcb8a', sunK: 5, fog: '#c2cfe6' }], [9.5, DAY], [12.9, { ...DAY, sunK: 4.6 }], [16.5, DAY],
  [18.6, { ...DAY, sun: '#ffbd74', sunK: 5.4, sky: '#b6bdea', fill: '#ffe2c8', fillK: 1, fog: '#cfc0c4', glow: '#ffd092', hor: [1.2, 0.8, 0.5], mid: [0.5, 0.54, 0.78], disc: '#ffc684' }],
  [19.8, { ...EVENING, sun: '#ffa266', sunK: 4.2, sky: '#b6aee0', skyK: 1.2, night: 0.2, dim: [1, 0.86, 0.8] }],
  [20.8, { ...EVENING, sun: '#ff9468', sunK: 0, sky: '#9490d2', skyK: 1.25, earth: '#5c5668', fill: '#d8a8c8', fillK: 0.75, fog: '#8d7fa8', glow: '#e8987c', hor: [0.95, 0.5, 0.38], mid: [0.3, 0.27, 0.52], top: [0.06, 0.1, 0.3], discK: 0.3, env: 0.2, cloud: 0.1, night: 0.6, dim: [0.62, 0.52, 0.66] }],
  [21.7, NIGHT], [24, NIGHT],
];
/** the title and making a character always happen in the evening, pages at noon */
export const TITLE = EVENING, PAGE = DAY;
/** a room by day and by night. Its lamps do the rest */
export const ROOM: readonly [Sky, Sky] = [
  { ...DAY, sun: '#ffe2ba', sunK: 1.5, sky: '#e6d8c0', skyK: 1.9, earth: '#8a6a4c', fill: '#ffdcb4', fillK: 0.7, fog: '#2a1c12', glow: '#2a1c12', disc: '#ffd9a8', env: 0.2, cloud: 0 },
  { ...DAY, sun: '#9db4ff', sunK: 0.35, sky: '#a898a8', skyK: 1.25, earth: '#5c4838', fill: '#ffd0a0', fillK: 0.55, fog: '#1c1410', glow: '#1c1410', disc: '#ffd0a0', discK: 0.7, env: 0.1, cloud: 0, night: 1, dim: [0.6, 0.5, 0.45] },
];
/** under the ground nothing changes with the hour. Cool light from nowhere so that nobody gets lost, the torches do the rest */
export const CELLAR: Sky = { ...DAY, sun: '#a9c0ea', sunK: 0.95, sky: '#8fa6d4', skyK: 1.5, earth: '#5a4a40', fill: '#9cb2de', fillK: 0.55, fog: '#0c0f16', glow: '#0c0f16', disc: '#9fb8e8', discK: 0.4, env: 0.12, cloud: 0, night: 0.8, dim: [0.62, 0.64, 0.7] };
/** the Sett: earth, roots and tins with holes in them. Brown swallows blue light, so it gets lamplight from everywhere and a green day from the holes above */
export const DEN: Sky = { ...DAY, sun: '#fff0d8', sunK: 2.2, sky: '#cdc9bd', skyK: 2.6, earth: '#7c624a', fill: '#ecd3b4', fillK: 0.8, fog: '#120d09', glow: '#120d09', disc: '#ffdca4', discK: 0.5, env: 0.16, cloud: 0, night: 0.62, dim: [0.8, 0.72, 0.6] };
export const SWAP = [5, 20.8] as const;
/** where the light comes from. Low in the east in the morning, over your shoulder at noon, low in the west in the evening; the moon takes the same way, slower. `z` = towards or away from the camera, every region has its own */
export function sunAt(h: number, z: number): [number, number, number] {
  const [a, b] = SWAP; if (h >= a && h < b) { const t = (h - a) / (b - a); return [Math.cos(Math.PI * t), 0.24 + 0.4 * Math.sin(Math.PI * t), z]; } const t = ((h - b + 24) % 24) / (24 - b + a); return [0.62 - 1.24 * t, 0.86, z];
}
