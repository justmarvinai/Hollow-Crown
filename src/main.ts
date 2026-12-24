import { PRESETS, Stage } from './render/stage';

const stage = new Stage(document.querySelector('canvas')!, PRESETS[(new URLSearchParams(location.search).get('q') ?? 'high') as keyof typeof PRESETS]);
await stage.load(() => {});
if (import.meta.env.MODE === 'lab') (globalThis as any).HC = (await import('./dev/lab')).lab(stage);
