/** Hob, Maud and Perrin in words: what they can do, what they know, and what they say on the way. Rules in docs/WRITING.md, numbers in ../mates.ts */
import type { PlaceId } from '../../sim/field';
import type { OfficerId } from '../duel';
import { POINT } from '../items';
import { SNARE } from '../moves';
import { DOWN, KNACKS, TRICKS, type MateId, type Role, type Stance, type Trick } from '../mates';

const v = (id: string) => KNACKS[id]!.v, w = (id: string) => KNACKS[id]!.w, pc = (x: number) => `${Math.round(x * 100)}%`, s = (x: number) => `${x} seconds`;
export const MATE_NAME: Record<MateId, string> = { hob: 'Hob', maud: 'Maud', perrin: 'Perrin' };
/** name, what kind of work it is, what they do in it */
export const ROLE_TEXT: Record<Role['id'], [string, string, string]> = {
  fighter: ['Fighter', 'Damage', 'Goes for whoever is bothering you. Hits hard and stands in the way of very little.'],
  loud: ['Loudmouth', 'Tank', 'Shouts until they all come to him, and then takes it.'],
  nurse: ['Nurse', 'Healing', 'Stays a few steps back and looks after whoever needs it most.'],
  matron: ['Matron', 'Tank', 'Stands in front with the apron up. Get behind her.'],
  archer: ['Archer', 'Damage', 'Stays a long way back and picks them off one at a time.'],
  poacher: ['Poacher', 'Support', 'Wire for whoever comes too close, and a whistle for the rest.'],
};
/** the moves nobody else has. [name, what it does] */
export const TRICK_TEXT: Record<Trick, [string, string]> = {
  chop: ['Both at Once', `In with everything he is holding. Whoever is hit takes a quarter more from all of you for ${s(TRICKS.chop.secs)}.`],
  holler: ['Oi!', `Everybody within ${Math.round(TRICKS.holler.r)} metres goes for him instead of you.`],
  crossed: ['Crossed', `Catches a blow in front of his face. ${pc(TRICKS.crossed.soft)} of it stops there.`],
  tend: ['Four Bars', `Sings to whoever is worst off. They get ${pc(TRICKS.tend.heal)} of their health back.`],
  apron: ['Behind Me', `For ${s(TRICKS.apron.secs)} whoever stands close to her takes ${pc(TRICKS.apron.soft)} less.`],
  slap: ['Clip on the Ear', `They lie down and sleep for ${s(TRICKS.slap.sleep)}.`],
  drawn: ['Long Draw', 'One arrow with the string at the ear. Whatever they were about to do, they stop.'],
  loop: ['Wire', `A snare on the ground. Whoever steps in it stands there for ${s(SNARE.foe)}.`],
  pipe: ['Two Fingers', `One whistle. Animals within ${Math.round(TRICKS.pipe.r)} metres lie down for ${s(TRICKS.pipe.secs)}, and people turn round to look.`],
};
export const KNACK_TEXT: Record<string, [string, string]> = {
  wide: ['Mind Your Heads', `Both at Once hits everybody within ${v('wide')} metres.`], minds: ['I Saw That', `${pc(v('minds'))} more damage to anybody who is attacking you.`], another: ['And Another', 'When somebody goes down to him, Both at Once is ready again.'], chorus: ['On Your Word', `The last blow of your chain calls Both at Once. Every ${s(w('chorus'))} at most.`],
  louder: ['Good Lungs', `The shout carries ${v('louder')} metres, and whoever hears it hits ${pc(w('louder'))} less hard.`], grudge: ['Same to You', `${pc(v('grudge'))} of every blow he takes goes back.`], swallow: ['Seen Worse', `A blow he catches gives him back ${pc(v('swallow'))} of his health.`], cart: ['Hang On', `He runs to you when you are below ${pc(v('cart'))} of your health.`],
  pockets: ['Finders', `He picks up coins for you and finds ${pc(w('pockets'))} more in them.`], knees: ['Up Again', `Once a fight he gets back on his feet by himself after ${s(v('knees'))}.`], debts: ['First Payment', `His first blow on anybody does ${pc(v('debts'))} more damage.`], mule: ['Stubborn', `Below ${pc(v('mule'))} of his health he takes ${pc(w('mule'))} less.`],
  dose: ['A Proper Dose', `Four Bars gives ${pc(v('dose'))} more health.`], second: ['Next, Please', 'Four Bars helps a second person as well.'], salts: ['Salts', `You move and hit ${pc(w('salts'))} faster for ${s(v('salts'))} after she has sung to you.`], floor: ['Not on My Floor', `Once a fight she keeps you from going down. You get ${pc(v('floor'))} of your health.`],
  starch: ['Starch', `Every blow she takes gives whoever is worst off ${(v('starch') * 100).toFixed(1)}% of their health.`], lights: ['Lights Out', `The clip reaches further, and they sleep ${s(v('lights'))} longer.`], ward: ['Room for All', `Her apron covers ${v('ward')} metres, and it heals whoever is behind it.`], bell: ['Visiting Is Over', `With ${v('bell')} of them around her the clip is ready again.`],
  bottle: ['Pass It Round', `When you drink, everybody gets ${pc(v('bottle'))} of their health back.`], quick: ['Up You Get', `She helps people up in half the time, and with ${pc(w('quick'))} of their health.`], linen: ['Clean Linen', `Near her, everybody who has not been hit for a moment heals slowly.`], dregs: ['Something in It', `Your flask gives you ${pc(v('dregs'))} more.`],
  through: ['Straight On', 'Long Draw goes through everybody in the way.'], farther: ['The Long Way', `Arrows do ${pc(v('farther'))} more for every metre they fly, ${pc(w('farther'))} at most.`], telling: ['Where It Hurts', `Whoever Long Draw hits takes ${pc(v('telling'))} more from all of you for ${s(w('telling'))}.`], next: ['Who Else?', 'When Long Draw puts somebody down, it is ready again.'],
  two: ['A Pair of Them', `${v('two')} snares at a time.`], barbs: ['Barbs', `A snare also hurts, and whoever stands in it takes ${pc(w('barbs'))} more for 3 seconds.`], carries: ['Teeth and All', `The whistle carries ${v('carries')} metres and holds ${s(w('carries'))} longer.`], ash: ['Handful of Ash', `Below ${pc(v('ash'))} of their health Perrin throws ash in every face close by. Every ${s(w('ash'))} at most.`],
  nimble: ['Elsewhere', `Perrin dodges ${pc(v('nimble'))} more of the heavy blows.`], skins: ['Nothing Wasted', 'Every animal leaves one more hide.'], hushed: ['Heels First', `You get ${pc(v('hushed'))} closer before anybody at work looks up.`], locks: ['Handy with a Pin', `${pc(v('locks'))} more coins in every chest.`],
};
export const STANCE_TEXT: Record<Stance, [string, string]> = { with: ['With me', 'They fight what fights you.'], hold: ['Hold', 'They stay where they are.'], wild: ['Go wild', 'They go for all they see.'] };
export const COMPANY_TEXT = {
  // ---------- cards and orders
  help: (n: string) => `Help ${n} up`, down: 'Down', comes: 'Comes along', on: (n: string) => `${n} comes along`, off: (n: string) => `${n} stays at the inn`, order: 'Tell them', all: 'Everybody', click: 'Click somebody or a place', far: 'At the inn', hint: ['Tab', 'Tap it to send them at whoever you point at. Hold it for more.'] as [string, string],
  // ---------- pages
  you: 'You', knacks: 'Knacks', knacksOf: (n: string) => `What ${n} knows`, points: (n: number) => (n === 1 ? '1 point' : `${n} points`), spent: 'No points', next: (l: number) => `The next one comes at level ${l}.`, most: 'That was the last one.', role: 'Their job', always: 'Always', trick: 'Their own moves', learn: 'Click to learn it', forget: 'Click to forget it', forgetMore: 'Click to forget it, and what is below it', before: 'Learn the one above it first', no: 'No points left', busy: 'Not in the middle of a fight', idleRow: 'Only counts in the other role', stances: 'Orders', fights: (n: number) => (n === 1 ? '1 fight with you' : `${n} fights with you`),
  own: 'Their own clothes', ownNote: 'What you give them counts either way.', /** their numbers, where yours are said differently */
  rows: { soak: (x: number) => (Math.abs(x - 1) < 0.005 ? 'Feels every blow in full.' : `Takes ${pc(Math.abs(1 - x))} ${x > 1 ? 'more' : 'less'} from every blow.`), grit: 'How much it takes to put them down.', main: (a: string, n: number) => [a, `${n}`, `${(n * POINT.main * 100).toFixed(0)}% more damage.`], dodge: (x: number, block: boolean) => [block ? 'Catches' : 'Dodges', pc(x), block ? 'How many of the blows he sees coming end on his weapon.' : 'How many heavy blows hit nothing but air.'], cool: (x: number) => ['Cooldowns', `-${pc(x)}`, 'Their own moves are ready again sooner.'], move: (x: number) => ['Walking speed', `+${pc(x)}`, 'Quicker on their feet in a fight.'], flask: (x: number) => ['Healing', `+${pc(x)}`, 'More health from every song and every sip.'], find: (x: number) => ['Better finds', `+${pc(x)}`, 'Only the best of all of you counts.'] } as { soak: (x: number) => string; grit: string; main: (a: string, n: number) => [string, string, string]; dodge: (x: number, block: boolean) => [string, string, string]; cool: (x: number) => [string, string, string]; move: (x: number) => [string, string, string]; flask: (x: number) => [string, string, string]; find: (x: number) => [string, string, string] }, gear: 'What the gear can do', noGear: 'Epic and legendary pieces do things of their own.', only: (n: string) => `Does nothing for ${n}.`,
  other: (n: string) => `${n} can't use this`, can: (n: string[]) => `${n.join(' and ')} can use this`, who: (t: string, l: number) => `${t}. Level ${l}.`, news: (n: string) => `${n} has something to learn`, about: 'Everybody shares one bag and your level.', calm: `Nobody dies. Whoever goes down sits there until you help them up, or until it has been quiet for ${Math.round(DOWN.calm)} seconds.`,
};

/** what they call out. One of these, never the same one twice in a row */
export type Bark = 'idle' | 'night' | 'fight' | 'elite' | 'win' | 'low' | 'down' | 'up' | 'lift' | 'foe' | 'place' | 'with' | 'hold' | 'wild' | 'hello' | 'chest' | 'find' | OfficerId;
export const BARKS: Record<MateId, Record<Bark, string[]>> = {
  hob: {
    idle: ['Slower. The good knee does all the work.', 'I used to drive this road. It was shorter.', "If you see a mule with one white ear, it's mine.", "There's a man in Fenside I still owe for a goose.", "I've had a stone in my boot since the bridge.", 'Do you do this every day?', 'My knee says rain. It always says rain.'],
    night: ["I can't see my own feet.", 'I sold my lantern. It was a good price.'], fight: ["That's a lot of them.", 'Mind my hat.', "Which one's mine?", 'All right. All right.'], elite: ["That's Wat. I owe him for a harness.", 'You take the front half.'], win: ['Is that all of them? Good.', "I'm sitting down for a minute.", 'Nobody touch my knee.'], reeve: ['He had hands like shovels. Did you see?', "I'd have let him have the field, to be honest."], huntmaster: ['He counted fair, I will say that for him.', 'Can we go somewhere without trees now?'], low: ["You're bleeding on my boots.", 'Drink something!'],
    down: ['That was the good knee.', "I'll just lie here."], up: ["Much obliged. I'll owe you.", "I'm up. Don't let go yet."], lift: ['Up you get.', 'Come on, take my arm.'], foe: ['That one? Really?', "I'm going, I'm going."], place: ["Here? I'll stand here, then.", "It's a bit draughty."], with: ['Coming!', 'Wait for me.'], hold: ["I'll be right here.", 'Suits me.'], wild: ['All of them?', "Don't blame me."], hello: ['Ready when you are.', "Right. Where's the cart?"], chest: ["Is anybody looking?", 'After you.'], find: ['What would somebody pay for that?', "I'd know a man for that."],
  },
  maud: {
    idle: ['You drag your left foot.', 'When did you last eat something?', "That's plantain. It's good for stings, and nobody ever believes me.", "Don't scratch it.", 'I had twenty beds. Two of them by a window.', "I've got the start of that song. I've never known the end.", 'Somebody has been through here with muddy boots. You, I think.'],
    night: ['Mind the ditch. I set three legs from that ditch.', "People get up at this hour. Mine always did."], fight: ['Oh, damn it.', "I know that one. He's got gout.", 'Stand where I can see you.', 'Get off them!'], elite: ['Somebody take that hammer away from him.', "He's worn his hands to the bone, look."], win: ["Who's bleeding? Hands up.", 'Let me see that arm.', 'Leave them lie. They need it.'], reeve: ["Something had grown right through him. I haven't got a word for it.", 'He was tired. Anybody could see that.'], huntmaster: ['I put his coat over him. Somebody should.', "That arm wasn't his any more. Not from the elbow down."], low: ["You're white as a sheet. Drink.", 'Come here, damn it!'],
    down: ['Oh, damn and blast.', 'Give me a minute.'], up: ['I can walk.', 'Your hands are filthy. Thank you.'], lift: ["Up. You're not dying.", 'Stop making a fuss.'], foe: ['With pleasure.', 'That one? Good.'], place: ['Fine. Like a post.', 'Here, then.'], with: ["I'm here.", "Don't run so."], hold: ['I could do with a stand.', 'Go on, then.'], wild: ['About time.', "Right. Sleeves up."], hello: ["I've packed bandages. You'll need them.", 'Go on. I walk faster than I look.'], chest: ["That isn't yours. Is it?", 'See if there is any linen.'], find: ['Boil that before you wear it.', 'Somebody was proud of that.'],
  },
  perrin: {
    idle: ['There was a hare there. You walked past it.', 'Heel first. You sound like furniture.', "I don't like roads. Everybody knows where you're going.", "Wind's from the left. Good.", "I've slept in that hedge.", 'You hum when you think nobody can hear.', "Somebody's been up that tree. It wasn't me."],
    night: ['This is when I used to get up.', "Don't look at the lantern. Look next to it."], fight: ['Stay out of my line.', "They've seen us. You, I mean.", 'Keep them over there.', 'Which one first?'], elite: ["That's a lot of arrows.", "Don't let that one near me."], win: ['I want those arrows back.', 'Two missed. That was the wind.', 'Quiet again. Good.'], reeve: ['I had three of his hams. He never shut a window.', "He'd have hanged me, that one. After the harvest."], huntmaster: ['Somebody has to let his horse out.', 'He let me go, once. Did I tell you that?'], low: ['Get behind me. Go on.', "You're limping. Drink."],
    down: ['Oh. That was stupid.', "I'll lie very still. It's worked before."], up: ['You smell of horse. Thank you.', "Where's my bow?"], lift: ["Up, while they're looking the other way.", 'Quick. Lean on me.'], foe: ['The one with his hat on crooked? All right.', 'I see him.'], place: ["Good spot. I can see the path from here.", "I'd have picked the tree."], with: ['Behind you.', 'I was already here.'], hold: ['I can sit still for a day.', "Go on. You won't see me."], wild: ['Everything? That takes arrows.', "They won't hear the first one."], hello: ["I've been up since three.", 'Is there a back door?'], chest: ['That lock is for show.', 'Let me listen to it first.'], find: ['Somebody will miss that.', 'That would have cost me a winter in the lodge.'],
  },
};
/** the first time you come to a place with them */
export const PASSING: Partial<Record<PlaceId, [MateId, string][]>> = {
  gate: [['hob', "Twopence, every time. I've paid that man a house."]], floor: [['hob', "Wat's a decent man. He once lent me a harness."], ['maud', 'I can hear his back from here.']], barley: [['maud', "Marsh had this cut in one day, with nine people."], ['hob', "Stay on the path. She counts the stalks."]], orchard: [['hob', "I'm not going near that tree."]], pond: [['hob', "One of those geese knows me."], ['maud', "I'd have the big one with onions."]], candles: [['maud', 'My window was the one on the left.']],
  square: [['hob', "If a woman with a red basket comes, I'm not here."]], northgate: [['hob', "Ansel still owes me fourpence. It's usually the other way round."]], garden: [['maud', "Grete's got the patience. I've got the arms."]], leat: [['maud', 'I washed four hundred sheets in that.']],
  woodgate: [['hob', "I've driven past this gate for twenty years. Nobody ever told me to turn in."]], hearth: [['maud', "It's swept. Who sweeps, out here?"], ['hob', "Now that's a proper roof."]], hollow: [['maud', 'I used to send people down here with a headache. It worked better than what I had.']], kennels: [['perrin', 'Forty hounds. He knew every name.'], ['hob', "Dogs don't like me. Dogs know."]], kingoak: [['perrin', 'I spent a winter in that. Third branch, on the left.']], pits: [['hob', 'I went into one of these with a cart once. In the dark, backwards.']], wallow: [['perrin', "Don't stop in here. That's his bath."], ['maud', 'Keep your boots on.']], beechhall: [['perrin', "Come here before it's light one morning. Without him, he clanks."], ['hob', "It's like church. I don't know where to put my hat."]], settmouth: [['perrin', "That's my front door."], ['hob', "I'm not good with low ceilings."]], standgate: [['perrin', "I won't say anything in there. He'd know my voice."]],
  commons: [['perrin', 'That was my bed. The one with the shelf.']], larder: [['maud', "I've eaten at this table, haven't I? You people sold me that ham."], ['hob', 'So this is where the geese went.']], run: [['perrin', "Stay on the left. I dug the right side, and I was drunk."]], round: [['perrin', "That's Nan. She taught me to walk."]],
};
/** short talks on the way. You can have a line as well */
export const BANTER: { who: MateId[]; say: [MateId | 'you', string][] }[] = [
  { who: ['hob', 'maud'], say: [['hob', 'Can you do anything about a knee?'], ['maud', "I can take it off."], ['hob', "It's a lot better, actually."]] },
  { who: ['hob', 'maud'], say: [['maud', "What's that smell?"], ['hob', "It's the hat."], ['maud', 'Then walk behind me.']] },
  { who: ['hob', 'maud'], say: [['hob', 'What did they pay you, up at the infirmary?'], ['maud', 'Eggs, mostly.'], ['hob', 'How many eggs?']] },
  { who: ['hob', 'maud'], say: [['maud', 'Who taught you to hold an axe like that?'], ['hob', 'A tree.']] },
  { who: ['hob', 'maud'], say: [['hob', "What's that you keep singing?"], ['maud', "You're too young for it."], ['hob', "I'm forty-six."]] },
  { who: ['hob', 'maud'], say: [['hob', 'If I go down, leave the hat on.'], ['maud', "I've had stranger requests. One wanted his pig."]] },
  { who: ['hob', 'maud'], say: [['maud', 'You owe me sixpence.'], ['hob', "We've known each other for two days!"], ['maud', 'For the bandage.']] },
  { who: ['hob', 'perrin'], say: [['hob', 'Do I owe you money?'], ['perrin', 'A goose.'], ['hob', 'That was you?']] },
  { who: ['hob', 'perrin'], say: [['perrin', 'Your left boot squeaks.'], ['hob', 'It always has.'], ['perrin', "I know. I've listened to it go past for six years."]] },
  { who: ['hob', 'perrin'], say: [['hob', "What's the best thing you ever poached?"], ['perrin', "A pie. It was on the Huntmaster's window."], ['hob', 'Was it good?'], ['perrin', "He'd made it himself. No."]] },
  { who: ['maud', 'perrin'], say: [['maud', "I paid for a bed for you. At the inn."], ['perrin', 'I was in it.'], ['maud', 'And?'], ['perrin', 'I slept underneath.']] },
  { who: ['maud', 'perrin'], say: [['perrin', 'You set my arm once. Eight years ago.'], ['maud', "I'd remember."], ['perrin', 'I said I was a roofer.'], ['maud', 'The one who fell off the church!'], ['perrin', 'There was no church.']] },
  { who: ['maud', 'perrin'], say: [['maud', 'Are those nettles in your pocket?'], ['perrin', 'Supper.'], ['maud', 'Boil them twice.']] },
  { who: ['perrin'], say: [['you', 'How far can you shoot with that?'], ['perrin', 'How far is that gate?'], ['you', 'What gate?'], ['perrin', 'That far.']] },
  { who: ['perrin'], say: [['perrin', 'Do you ever look up?'], ['you', 'At what?'], ['perrin', 'I sat over this path for ten years. Nobody has ever looked up.']] },
  { who: ['perrin'], say: [['perrin', 'He gave me a blanket. The Huntmaster, the night he caught me.'], ['you', 'And then?'], ['perrin', 'He left the door open and went to bed.']] },
  { who: ['hob'], say: [['hob', 'Do you ever sleep on a cart now?'], ['you', "I haven't tried."], ['hob', "I'd wake you up this time."]] },
  { who: ['hob'], say: [['hob', "You're not from here, are you?"], ['you', 'Why?'], ['hob', "You pay for things."]] },
  { who: ['maud'], say: [['maud', 'Show me your hands.'], ['you', 'Now?'], ['maud', "I've seen better hands on a scarecrow. Put some fat on them."]] },
  { who: ['maud'], say: [['you', 'Do you miss it? The infirmary?'], ['maud', 'The mornings. Somebody always had the window open before I was up.'], ['maud', 'I never found out who.']] },
];
