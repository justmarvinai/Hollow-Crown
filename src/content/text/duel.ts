/** Words for duels: commands, what everything does there, what the officers do and say, and the pages around it. Rules in docs/WRITING.md, numbers from ../duel.ts */
import { DUEL, EFFECTS, HUNT, KINDS, SKILL_DUEL as N, type Effect, type Gifts, type HuntMove, type Kind, type OfficerId, type ReeveMove, type Skill } from '../duel';
import { ABILITY_TEXT } from './skills';
import { TRICK_TEXT } from './mates';

const pc = (x: number) => `${Math.round(x * 100)}%`, v = (s: Skill) => pc(N[s].v!), w = (s: Skill) => pc(N[s].w!), his = (n: number) => (n === 1 ? 'his next turn' : `${n} of his turns`), own = (n: number) => (n === 1 ? 'your next turn' : `${n} turns`); void EFFECTS;
export const KIND_TEXT: Record<Kind, string> = { slash: 'Slash', pierce: 'Pierce', blunt: 'Blunt', fire: 'Fire', frost: 'Frost', light: 'Light' };
export const skillName = (s: Skill): string => (s in ABILITY_TEXT ? ABILITY_TEXT[s as keyof typeof ABILITY_TEXT] : TRICK_TEXT[s as keyof typeof TRICK_TEXT])[0];

/** what a command says when you point at it */
export const CMD = {
  strike: ['Strike', 'Adds 1 Resolve.'], cut: ['Cut the Sheaves', 'Takes down up to two. Adds 1 Resolve.'], guard: ['Guard', `Half of every blow until your next turn, which comes sooner. Adds 1 Resolve.`], flask: ['Flask', 'About half of somebody\'s health back.'],
  back: ['Step Back', `A blow does ${pc(1 - DUEL.back.taken)} less to you in the back row, and yours ${pc(1 - DUEL.back.dealt)} less to him.`], backFar: ['Step Back', `A blow does ${pc(1 - DUEL.back.taken)} less to you in the back row. Your weapon reaches from there.`], up: ['Step Up', 'Into the front row. The more of you stand there, the less his swings do to each.'],
  mark: (n: string) => ['Look Here', `He turns from ${n} to you.`], markYou: ['Look Here', 'He turns from you to whoever does this.'], horn: ['Blow the Horn', 'He thinks somebody has called off the hunt. Works once.'],
  help: (n: string, x: number = DUEL.up) => [`Help ${n} Up`, `Back on their feet with ${pc(x)} of their health.${x < DUEL.up ? ' Less every time.' : ''}`], free: (n: string) => [`Cut ${n} Loose`, 'They get their next turn after all.'], helpYou: (x: number = DUEL.up) => ['Help You Up', `Back on your feet with ${pc(x)} of your health.${x < DUEL.up ? ' Less every time.' : ''}`], freeYou: ['Cut You Loose', 'You get your next turn after all.'],
} as const;
/** why something can't be done now */
export const NO: Record<'resolve' | 'nobody' | 'flask' | 'whole' | 'alone', string> = { resolve: 'Not enough Resolve', nobody: 'Nothing to use it on', flask: 'The flasks are empty', whole: 'They are in full health', alone: 'There is nobody to stand behind' };
/** every ability in a duel, in one line or two */
export const SKILL_LINE: Record<Skill, string> = {
  rush: 'Straight into him. His next turn comes later.', hook: 'Drags him off balance. His next blow is weaker.', lowwall: `You take the next blow for everybody, and only ${v('lowwall')} of it gets through. Then you shove him back.`,
  banner: `Everybody takes ${v('banner')} less for ${his(N.banner.n!)}.`, dare: `He goes for you, and hits ${v('dare')} softer. Good for ${N.dare.n} blows.`, oath: `Half of every blow is put off for ${his(N.oath.n!)}. Hurting him pays it off.`,
  judgement: `Spends all your Resolve, ${N.judgement.spend} at least. Each one makes it heavier.`, gate: `Stops ${v('gate')} of his next blow for everybody.`, last: `You can't go down for ${his(N.last.n!)}, and you get ${v('last')} of your health back.`,
  bright: `Jumps from one to the next. Heals everybody ${v('bright')}.`, knell: 'One low note. His next turn comes much later.', under: 'One long note with three blows in it.',
  refrain: `Does the last ability again, whoever it was. ${v('refrain')} as strong.`, lullaby: 'He nods off a little. The next blow is a critical hit.', round: `Your next ${N.round.n} abilities are done twice, the second time ${v('round')} as strong.`,
  choir: `For ${his(N.choir.n!)} every Strike hits everybody and heals all of you a little.`, requiem: `Heals everybody ${v('requiem')}. Whoever would go down in ${his(N.requiem.n!)} stays up.`, discord: `Halves his next blow, and he hits himself.`,
  pull: 'Hits everybody.', cut: 'Three times through him. Three presses.', flense: 'A blade that comes back. Cuts twice.',
  blood: `Costs ${v('blood')} of your health. For ${own(N.blood.n!)} you are ${w('blood')} faster and your blows heal you.`, feint: 'The next blow at you misses, and yours after that is a critical hit.', trophy: `Everybody does ${v('trophy')} more to him for ${his(N.trophy.n!)}. Break him in that time for ${N.trophy.w} Resolve.`,
  headsman: `One blow with everything in it. ${v('headsman')} more while he is down.`, harvest: `Hits everybody. For ${own(N.harvest.n!)} your Strikes bring one more Resolve.`, swing: `All the way round. ${v('swing')} stronger for everything else it hits.`,
  weather: `Arrows on everybody, and on him again before each of ${his(N.weather.n!)}.`, nail: 'Pins his coat down. He can only pick somebody in the front row, and comes later.', lime: `Burns him for ${his(N.lime.n!)} and takes ${w('lime')} off his next blow.`,
  ground: 'One arrow on the way into the back row. The next blow at you misses.', wire: `The next time he comes at you he trips. The blow after that does ${w('wire')} more.`, strawman: 'Takes the next blow for everybody, and bursts.',
  yard: `Spends all your Resolve, ${N.yard.spend} at least. Each one makes it hit harder.`, hawk: `She comes down on him after each of ${his(N.hawk.n!)}.`, quiver: `For ${own(N.quiver.n!)} your turns come twice as fast.`,
  chop: `He takes ${v('chop')} more from everybody for ${his(N.chop.n!)}.`, holler: `He goes for Hob, and hits ${v('holler')} softer. Good for ${N.holler.n} blows.`, crossed: `Hob steps in front of whoever is hit next and lets ${v('crossed')} of it through.`,
  tend: `Heals one of you ${v('tend')} and the others ${w('tend')}.`, slap: 'His next turn comes later. Anybody else goes to sleep.', apron: `Everybody takes ${v('apron')} less for ${his(N.apron.n!)}.`,
  drawn: 'One arrow with everything behind it.', loop: `A wire in front of all of you. The next time he comes he trips, and his turn after that is later.`, pipe: `His next blow is ${v('pipe')} weaker. Dogs lie down, people stop and look.`,
};
/** where something means more than usual, because of who stands there */
const SKILL_THERE: Partial<Record<OfficerId, Partial<Record<Skill, string>>>> = {
  reeve: { hook: `Bites into the maul and pulls ${N.hook.v} sheaves off it.`, pull: 'Hits everybody. Takes a sheaf off the maul.', swing: `All the way round. ${v('swing')} stronger for everything else it hits, sheaves too.`, weather: `Arrows on everybody, and on him again before each of ${his(N.weather.n!)}. Takes all sheaves down.`, lime: `Burns him for ${his(N.lime.n!)} and takes ${w('lime')} off his next blow. Takes all sheaves down.`, slap: 'His next turn comes later. A harvester goes to sleep.', knell: 'One low note. His next turn comes much later. Takes all sheaves down.' },
  huntmaster: { hook: 'Drags him off balance, and out of the high seat. His next blow is weaker.', slap: 'His next turn comes later. A hound goes to sleep.', pipe: `The hounds lie down, his next blow is ${v('pipe')} weaker, and he leans too far out of the high seat.`, dare: `He turns to you, and hits ${v('dare')} softer. Good for ${N.dare.n} blows.`, holler: `He turns to Hob, and hits ${v('holler')} softer. Good for ${N.holler.n} blows.` },
};
export const skillLine = (s: Skill, at?: OfficerId) => (at && SKILL_THERE[at]?.[s]) || SKILL_LINE[s];
/** what is on somebody. [name, what it means] */
export const EFFECT_TEXT: Record<Effect, string> = {
  guard: 'Guarding', wall: 'Takes the next blow for everybody', dare: 'He goes for this one', oath: 'Half of every blow is put off', last: "Can't go down", blood: 'Faster, and blows heal', feint: 'The next blow misses', sure: 'Next blow is a critical hit', round: 'Next ability is done twice', vow: 'Stays up once', harvest: 'Strikes bring one more Resolve', quiver: 'Turns come twice as fast', dodge: 'The next blow misses', cross: 'Steps in front of the next blow', tied: 'Tied up. Loses the next turn', flower: 'Flowers. At three they walk over to him',
  banner: 'Everybody takes less', apron: 'Everybody takes less', choir: 'Strikes hit everybody and heal', gate: 'Stops most of the next blow', straw: 'Takes the next blow', wire: 'He trips when he comes', loop: 'He trips when he comes', seat: 'Up in the high seat. Swords and axes barely reach him',
  trophy: 'Takes more damage', rain: 'Arrows before each turn', lime: 'Burns before each turn', open: 'Takes more damage', nail: 'Can only pick the front row', hawk: 'The hawk comes after each turn', jar: 'The next blow does more', drowsy: 'The next blow is a critical hit', weak: 'His next blow is weaker',
};

// ------------------------------------------------------------------ the officers
export type Speaker = 'him' | 'you';
export const OFFICER: Record<OfficerId, { name: string; land: string; intro: string; /** about the piece of the crown he had */ piece: string; /** whoever fights for him */ help: string; moves: Record<string, [string, string]>; phases: string[]; lines: Record<string, [Speaker, string]>; fields: string[]; again: Record<string, [Speaker, string]> }> = {
  reeve: {
    name: 'The Reeve', land: 'The Long Acre', intro: 'He is bringing in the last field in Kingsacre by himself. He has been at it since May.', piece: 'It had grown into his chest. It is warm.', help: 'Harvester',
    phases: ['The Harvest', 'All Hands', 'The Last Sheaf'],
    moves: {
      reap: ['Mowing', 'The front row. Leaves sheaves standing.'], drop: ['Post Driver', 'One of you, and hard.'], bind: ['Tying Up', 'Every sheaf that still stands goes onto his maul.'], load: ['The Whole Load', "The front row, with all the sheaves on the maul. Can't be parried."],
      thresh: ['Threshing', 'The front row. Five blows in time.'], rope: ['Straw Rope', 'Ties one of you up. Guard, and it slips off.'], call: ['All Hands', 'Calls people out of the corn. They bring him sheaves.'],
      wort: ['Crownwort', 'All of you. One flower for whoever is not guarding.'], twice: ['Out and Back', 'The front row, twice.'], last: ['The Last Sheaf', "One of you. Kills whoever takes it unprepared. Can't be parried."],
    } satisfies Record<ReeveMove, [string, string]>,
    /** he goes through his list while he works */ fields: ['Goose Field. Done.', 'Mill Field. Done.', "Parson's Piece. Done.", 'Six Acre. Done.', 'Nether Croft. Done.', 'Akers Corner. Done.', 'Far Ham. Done.'],
    lines: {
      enter1: ['him', 'Goose Field, done. Mill Field, done.'], enter2: ['him', "You're late. The others started at five."], bare: ['him', "Who's had my sheaves?"], mow: ['him', "Give it here. I'll do it myself."], shard: ['him', 'It has to be in by dark.'], rise: ['him', 'Where was I?'], alone: ['him', "They're late. All of them."],
      fall1: ['him', 'Is it all in?'], fall2: ['you', "It's all in."], fall3: ['him', 'Good. Then send them home.'],
    },
    again: { enter2: ['him', "You're late again."] },
  },
  huntmaster: {
    name: 'The Huntmaster', land: 'The Stand', intro: 'He gives everything he hunts a head start of twenty. He has been counting since May.', piece: 'It had grown into his bow arm. There is moss on it.', help: 'Hound',
    phases: ['The Stand', 'On Foot', 'The Count'],
    moves: {
      shaft: ['One Arrow', 'For whoever he has picked out.'], slip: ['The Hounds', 'They go for whoever he has picked out.'], volley: ['Three at Once', 'All of you.'], clean: ['Clean Shot', "For whoever he has picked out. Half as hard if he has to turn to somebody else. Can't be parried."],
      thrust: ['Boar Spear', 'Whoever he has picked out, twice.'], net: ['Net', 'Ties up one of the others. Guard, and it slips off.'], climb: ['Up the Ladder', 'Into the high seat. Whatever hits everybody brings him down again.'], above: ['From Above', "For whoever he has picked out, and hard. Can't be parried."], sweep: ['Sweep', 'The front row.'],
      pair: ['Two Arrows', 'For whoever he has picked out.'], twenty: ['Twenty', "For whoever he has picked out. Kills. Make him lose count first."], listen: ['Listening', 'He has heard a horn, and waits for the next one.'], second: ['The Second One', 'For whoever bends down to help.'],
    } satisfies Record<HuntMove, [string, string]>,
    /** whom he picks out */ fields: ['You. Off you go.', 'That one next.', 'You, by the tree.', "You've rested enough.", 'Go on. Run.', 'That one is limping.'],
    lines: {
      enter1: ['him', 'You came over by the ford. You stopped twice.'], enter2: ['him', "I'll give you twenty. Off you go."], perrin: ['him', 'Lusk. I told you to go home.'], alone: ['him', "They'll come. They always come."], seat: ['him', 'Who took my ladder?'], down: ['him', 'All right. On foot, then.'], foot: ['him', "You don't run properly. None of you."], count: ['him', 'Twenty. It has to be fair.'],
      count5: ['him', 'Three. Four. Five.'], count10: ['him', 'Eight. Nine. Ten.'], count15: ['him', 'Fourteen. Fifteen.'], count20: ['him', 'Nineteen. Twenty.'], lost: ['him', 'Twelve. No. Did I say twelve?'], listen: ['him', 'Who blew that?'], rise: ['him', 'Still here?'],
      fall1: ['him', 'Where did I get to?'], fall2: ['you', 'Nineteen.'], fall3: ['him', "Then you've still got one. Go on."],
    },
    again: { enter2: ['him', "You again. I'll give you twenty."] },
  },
};
/** why somebody went down, and what helps. By move; guarded = they were ready for it */
export const FATAL: Record<ReeveMove | HuntMove | 'bite', string> = {
  reap: 'He mows the front row. The more of you stand there, the less it does to each. The back row is out of his reach as long as somebody is in front.', drop: 'The post driver goes for one of you. At the back you are picked more often. Guard with that person, or let Hob or a shield take it.', bind: 'He ties up every sheaf that still stands. Cut them first.',
  load: 'The Whole Load is as heavy as the sheaves on his maul. Cut them before he ties them up, or break him so that he drops them.', thresh: 'Threshing is five blows. Guard helps against all five, and so does Space, each time.', rope: 'Guard with whoever he looks at, and the rope slips off.', call: 'The harvesters bring him a sheaf every turn. Put them down first.',
  wort: 'A flower opens on everybody who is not guarding. At three they walk over to him.', twice: 'He comes back with the second swing. Press Space twice.', last: 'He names whoever hurt him the most. Guard, stand in for them, or break him before he gets there.',
  shaft: 'He shoots at whoever he has picked out, and guarding helps that person only half as much. Somebody else can take the mark off them.', slip: 'The hounds go for whoever he has picked out. Put them down first, or open the kennels before you come.', bite: 'The hounds go for whoever he has picked out. Put them down first, or open the kennels before you come.', volley: 'Three arrows for everybody. Press Space when they come down.', clean: 'He draws for a long time before the clean shot. When somebody else takes the mark, he has to turn, and it is half as hard.',
  thrust: 'The boar spear comes twice. Press Space twice.', net: 'Guard, and the net slips off. Somebody else can cut you loose as well.', climb: 'Whatever hits everybody brings him out of the high seat.', above: 'He only shoots from above while he is up there. Whatever hits everybody brings him down, and so do a hook and a whistle.', sweep: 'He sweeps the front row. The more of you stand there, the less it does to each.', pair: 'Two arrows for whoever he has picked out. Press Space twice.',
  twenty: `He counts to twenty in four turns. He loses count when the mark has gone from one to the next, or a blow has been turned aside in time, ${HUNT.lose} times.`, listen: '', second: 'He shoots at whoever bends down to somebody on the ground. Press Space when the ring closes, send somebody who can take it, or wait until he is on foot.',
};

// ------------------------------------------------------------------ the pages around it
export const DUEL_TEXT = {
  // ---------- on the screen
  turn: (n: string) => `${n}'s turn`, yourTurn: 'Your turn', resolve: 'Resolve', next: 'Next', then: 'Then, from his book', marked: 'Picked out', count: (n: number) => `He has counted to ${n}`, lost: (n: number) => `${n} of ${HUNT.lose} before he loses count`, weak: 'Weak', to: 'To', at: { row: 'Front row', all: 'Everybody', none: '' }, you: 'You', about: (n: number) => `about ${n}`, deadly: 'deadly', sheaves: (n: number) => (n === 1 ? '1 sheaf on the maul' : `${n} sheaves on the maul`), broken: 'Broken', muddled: 'Lost count?', phase: (n: number) => `${n} of 3`,
  helpAll: 'Help Up', getsUp: 'Gets back up', weakNow: 'He is weak to it', space: 'Space',
  cost: (n: number) => `${n} Resolve`, all: 'All your Resolve', allShort: 'All', free: 'Costs nothing', who: 'Whom?', back: 'Back', flasks: (n: number) => (n === 1 ? '1 left' : `${n} left`), kindWeak: (k: string) => `${k}. He is weak to it.`, straw: 'The straw soaks it up.', high: 'He is too high up for that.',
  perfect: 'Perfect', good: 'Good', parry: 'Parried', held: 'Held', early: 'Early', yes: 'Break', skip: 'Hold Space to skip', flower: (n: number) => `${n} of 3 flowers`,
  hint: { hit: 'Click as the ring closes', guard: 'Space as the ring closes', both: 'Space halves it. Right click turns it aside' },
  /** shown once, the first time each thing happens */
  first: { choose: ['Take your time', 'Nobody moves until you decide. Point at something to see where your next turn would be.'], ours: ['Click when the ring closes', 'Up to a fifth more damage.'], his: ['Press Space when the ring closes', 'Half the blow. Right click in a tighter moment turns it aside altogether.'], sheaf: ['He has left sheaves standing', 'He will tie them to his maul. Every one makes it heavier.'], sign: ["This one can't be turned aside", 'Space takes a quarter off it. Guard takes half.'], named: ['He has picked somebody', 'You can see whom next to his name.'], flower: ['A flower has opened', 'It wants the same thing again. Do something else and it closes.'], hands: ['People from the village', 'They bring him sheaves until they are put down.'], mark: ['He has picked one of you out', 'Guarding helps that one only half as much. Every blow they turn aside in time brings 1 Resolve. Somebody else can take the mark.'], hounds: ['Hounds', 'They bite whoever he has picked out.'], seat: ['He is up in the high seat', 'Swords and axes barely reach him. Whatever hits everybody brings him down.'], count: ['He counts to twenty', 'Then he shoots, and that kills. Pass the mark on or turn blows aside in time, and he loses count.'], down: ['Help them up', 'It costs somebody their turn.'] } as Record<string, [string, string]>,
  // ---------- before
  levelWord: 'Level', come: 'Bring along', stay: 'Leave here', stays: 'Stays at the inn', title: 'Who comes along?', rows: ['Front row', 'Back row'] as [string, string], front: 'Takes the blows', behind: 'Takes less, does less', reach: 'Takes less, and still reaches him', flip: 'Click to change rows', start: 'Go in', away: 'Turn back', needFront: 'Somebody has to stand in front', abilities: 'Abilities', change: 'Change', level: (n: number) => `Level ${n}`, his: 'What you can see from here', weakAt: 'Weak to', job: 'Job', retell: 'How it went', goOn: 'Back to him', giveUp: 'Walk away from him', retold: 'You have told it today already. Nobody pays for it twice.', nothing: 'They had heard it today already.', retellNote: 'You tell it, and everybody in The Spare Horse has been there themselves by the second mug.',
  // ---------- after
  victory: 'Victory', defeat: 'Not this time', results: 'Results', treasure: 'Treasure', kills: 'Put down', time: 'Time', dealt: 'Damage', best: 'Hardest blow', taken: 'Damage taken', perfects: 'Perfect presses', parries: 'Turned aside', next1: 'Continue', up: 'Level up', again: 'Again', other: 'Change something', leave: 'Leave', why: 'What did it', left: (n: number) => `He had ${n}% left.`, piece: 'A piece of the crown', most: 'Did the most', learn: (n: number) => (n === 1 ? '1 thing to learn' : `${n} things to learn`), strike: 'Strike',
  // ---------- cards of gear, knacks and panes
  inDuel: 'In a duel', pane: `This ability is stronger by a fifth.`, key: 'The abilities of this light cost one Resolve less.', paneOther: 'A little more damage, a little less taken.',
  // ---------- settings
  duels: 'Duels', auto: ['Timing', 'Automatic presses for you, evenly, and a little less well than a good hand.'], hand: 'By hand', autoWord: 'Automatic',
};
/** what a piece of gear, a trait or a knack is worth in a duel, in words */
export function giftText(g: Gifts): string {
  const o: string[] = [], add = (k: keyof Gifts, f: (x: number) => string) => { const x = g[k]; if (typeof x === 'number') o.push(f(x)); };
  add('hit', (x) => `Strikes do ${pc(x)} more damage`); add('art', (x) => `abilities do ${pc(x)} more damage`); add('less', (x) => `you take ${pc(x)} less damage`); add('crit', (x) => `${x}% more critical hits`); add('quick', (x) => `your turns come ${pc(x)} sooner`); add('start', (x) => `you start with ${x} more Resolve`); add('brk', (x) => `your blows wear him down ${pc(x)} faster`); add('push', () => 'your Strikes set him back a little'); add('heal', (x) => `your healing gives ${pc(x)} more`); add('own', (x) => `${pc(x)} of your health back every turn`); add('flask', (x) => `a flask gives ${pc(x)} more`); add('guard', (x) => `Guard lets ${pc(x)} less through`); add('open', (x) => `your first Strike does ${pc(x)} more damage`); add('low', (x) => `${pc(x)} more damage when he is below a third`); add('high', (x) => `${pc(x)} more damage while he is above two thirds`); add('back', (x) => `${pc(x)} more damage from the back row`); add('save', () => 'once, you stay up'); add('parry', (x) => `what you give back after turning a blow aside is ${pc(x)} harder`); add('rise', (x) => `whoever you help up gets ${pc(x)} more health`); add('all', (x) => `everybody takes ${pc(x)} less`);
  if (g.cheap) o.push(`${skillName(g.cheap)} costs 1 Resolve less`); if (g.more) o.push(`${skillName(g.more[0])} is ${pc(g.more[1])} stronger`); const t = o.join(', '); return t ? `${t[0]!.toUpperCase()}${t.slice(1)}.` : '';
}
export { KINDS };
