import './ui/style.css';
import './ui/hud.css';
import './ui/own.css';
import './ui/town.css';
import './ui/party.css';
import './ui/trades.css';
import './ui/duel.css';
import './ui/ride.css';
import { Game } from './app/game';
import { TEXT } from './content/text';
import { picture, sky } from './ui/art';
import { lay } from './ui/cut';
import { lay2 } from './ui/veil';

lay(document.documentElement.style); lay2(document.documentElement.style);
const load = document.createElement('div'); load.id = 'load'; load.innerHTML = '<div class="logo"></div><div class="bar"><div></div></div>'; document.body.append(load); const bar = load.querySelector<HTMLElement>('.bar div')!, logo = load.querySelector<HTMLElement>('.logo')!; void picture('logo').decode().then(() => { logo.style.backgroundImage = sky('logo'); logo.classList.add('on'); }, () => {}); document.documentElement.style.fontSize = `${Math.max(6, innerHeight / 108)}px`; document.title = TEXT.title;
try {
  const game = new Game(document.querySelector('canvas')!); await game.load((f) => (bar.style.width = `${f * 100}%`));
  if (import.meta.env.MODE === 'lab') { load.remove(); (globalThis as any).HC = (await import('./dev/lab')).lab(game); if (new URLSearchParams(location.search).has('live')) game.run(); } else { game.run(); load.classList.add('off'); setTimeout(() => load.remove(), 900); }
} catch (e) { console.error(e); const p = document.createElement('p'); p.style.cssText = 'max-width:46rem;text-align:center'; p.textContent = TEXT.failed; load.querySelector('.bar')!.replaceWith(p); }
