import './ui/style.css';
import { Game } from './app/game';
import { TEXT } from './content/text';

const load = document.createElement('div'); load.id = 'load'; load.innerHTML = `<h1>${TEXT.title}</h1><div class="bar"><div></div></div>`; document.body.append(load); const bar = load.querySelector<HTMLElement>('.bar div')!;
try {
  const game = new Game(document.querySelector('canvas')!); await game.load((f) => (bar.style.width = `${f * 100}%`)); load.classList.add('off');
  if (import.meta.env.MODE === 'lab') { load.remove(); (globalThis as any).HC = (await import('./dev/lab')).lab(game); if (new URLSearchParams(location.search).has('live')) game.run(); } else game.run();
} catch (e) { console.error(e); load.innerHTML = `<h1>${TEXT.title}</h1><p style="max-width:30em;text-align:center">${TEXT.failed}</p>`; }
