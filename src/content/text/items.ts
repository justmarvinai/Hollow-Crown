/** Names and lines for everything you can own. Rules in docs/WRITING.md. */
import { POWERS, TRAITS, type Kind, type PowerId, type SetId, type StatId, type TraitId } from '../items';

const pc = (x: number) => `${Math.round(x * 100)}%`, P = (k: PowerId) => POWERS[k].v, T = (k: TraitId) => TRAITS[k];
type Piece = 'helm' | 'chest' | 'hands' | 'legs' | 'boots';

export const ITEMS = {
  rarity: ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'],
  kind: { weapon: 'Weapon', helm: 'Head', chest: 'Body', hands: 'Hands', legs: 'Legs', boots: 'Feet', charm: 'Charm' } as Record<Kind, string>,
  weight: { heavy: 'Heavy', medium: 'Medium', light: 'Light' },
  sets: {
    warden: { name: 'Windhover', helm: 'Kestrel Helm', chest: 'Windhover Plate', hands: 'Hawking Gauntlets', legs: 'Blue Tabard', boots: 'Riding Boots' },
    tithe: { name: 'Tithe Guard', helm: 'Sheaf Helm', chest: 'Ploughshare Plate', hands: 'Counting Gauntlets', legs: 'Bailiff Skirts', boots: 'Iron Boots' },
    reaver: { name: 'Fox', helm: 'Fox Hood', chest: 'Fox Harness', hands: 'Trapper Gloves', legs: 'Trapper Kilt', boots: 'Trapper Boots' },
    carter: { name: 'Carter', helm: 'Feed-sack Hood', chest: 'Horse Collar', hands: 'Driving Gloves', legs: 'Leather Apron', boots: 'Shire Boots' },
    cantor: { name: 'Bells', helm: 'Bell Hood', chest: 'Ringing Robe', hands: 'Ringing Sleeves', legs: 'Choir Skirts', boots: 'Quiet Shoes' },
    gleaner: { name: 'Gleaner', helm: 'Poppy Headcloth', chest: 'Straw Mantle', hands: 'Linen Wraps', legs: 'Gleaning Skirts', boots: 'Field Shoes' },
  } as Record<SetId, { name: string } & Record<Piece, string>>,
  /** weapons and charms: name, and a line when there is something to say */
  base: {
    sword: ['Sword and Shield', ''], share: ['Coulter and Lid', 'A plough knife with a better handle.'], leaf: ['Hedge Blade and Winnow', 'The basket has stopped more than chaff.'],
    staff: ['Choir Staff', ''], crook: ["Shepherd's Crook", 'The sheep went home by themselves.'], lantern: ['Harvest Lantern', 'For people who work late.'],
    mace: ["Verger's Mace", 'Carried in front of the bishop.'], star: ['Clapper and Chain', 'The bell has been quieter since.'], hammers: ["Smith's Pair", ''], great: ['Gate Sword', 'Hung over a gate for sixty years.'],
    pole: ['Quarterstaff', ''], tome: ['Quill and Hymnal', 'Page forty is missing.'], crossbow: ['Warren Crossbow', 'For rabbits. Large rabbits.'], short: ['Riding Sword', ''],
    knives: ['Eel Knives', 'They never quite stop smelling of it.'], greataxe: ['Felling Axe', 'Made for oaks.'], spear: ['Boar Spear', 'The bar is there so the boar stops.'], bows: ['Pair of Latchbows', ''],
    axes: ['Pair of Axes', ''], hooks: ['Reaping Hooks', 'One of them is left-handed.'], mauls: ['Post Mauls', 'Good for fences.'],
    feather: ['Goose Feather', 'Taken without asking.'], dolly: ['Corn Dolly', 'You are supposed to burn it in spring.'], brass: ['Horse Brass', 'The horse was called Duke.'], holed: ['Holed Stone', 'Hang it over the bed, says everyone.'],
    key: ['Old Key', 'It fits something.'], whistle: ['Bone Whistle', 'Dogs come. So does Hob.'], bell: ['Ram Bell', ''], token: ['Toll Token', 'Good for one cart, one way.'],
  } as Record<string, [string, string]>,
  stat: { def: 'Defense', int: 'Intelligence', str: 'Strength', vit: 'Vitality', ward: 'armour', crit: 'critical chance', critd: 'critical damage', back: 'damage from behind', cool: 'shorter cooldowns', move: 'walking speed', rate: 'attack speed', flask: 'flask healing', kill: 'health for each kill', find: 'better finds', dash: 'faster dash recharge' } as Record<StatId, string>,
  /** what people call a piece that is good at this */
  adj: { def: 'Stubborn', int: 'Clever', str: 'Strong', vit: 'Hearty', ward: 'Thick', crit: 'Keen', critd: 'Rude', back: 'Sly', cool: 'Brisk', move: 'Restless', rate: 'Quick', flask: 'Thirsty', kill: 'Grateful', find: 'Lucky', dash: 'Nimble' } as Record<StatId, string>,
  owned: (who: string, what: string) => `${who}${who.endsWith('s') ? "'" : "'s"} ${what}`,
  trait: {
    opener: `${pc(T('opener').v)} more damage to anyone who is still unhurt.`, finisher: `${pc(T('finisher').v)} more damage to anyone below a quarter of their health.`,
    steady: `Below ${pc(T('steady').w!)} health you take ${pc(T('steady').v)} less damage.`, clear: 'Dash through a blow and every ability is ready half a second sooner.',
    padded: `The first blow in ${T('padded').w} seconds does half.`, mending: `After ${T('mending').w} seconds without being hit, your health comes back slowly.`,
    busy: 'Hit three people with one swing and every ability is ready a second sooner. Works every two seconds.', grip: `Heavy attacks do ${pc(T('grip').v)} more damage.`,
    rooted: "Heavy blows can't knock you off balance.", stride: `For two seconds after a kill you walk ${pc(T('stride').v)} faster.`,
    spring: `The first blow after a dash does ${pc(T('spring').v)} more damage.`, slip: 'Dash through a blow and you get the dash back.',
    dregs: 'A flask also gives you all your dashes back.', crumbs: 'Kills refill your flasks twice as fast.',
  } as Record<TraitId, string>,
  power: {
    ringing: { name: 'Dinner Bell', does: `A perfect block knocks everyone within ${P('ringing')} metres off balance.`, line: 'Everybody stops what they are doing.' },
    ram: { name: 'Bailiff Knocking', does: 'Shield Rush is ready again at once when you drive someone into a wall.', line: 'He only ever knocked once.' },
    standard: { name: 'Third Rank', does: `Near your banner you do ${pc(P('standard'))} more damage.`, line: 'Two rows back, the view is better.' },
    verdict: { name: 'Second Opinion', does: 'Judgement leaves you half your Guard.', line: 'It was the same as the first.' },
    sixth: { name: 'Six to a Bench', does: `You can keep ${P('sixth')} notes in the field.`, line: 'If nobody breathes out.' },
    encore: { name: 'Once More from the Top', does: `Refrain plays twice. The second time does ${pc(P('encore'))} of the damage.`, line: 'Brother Ansel taught singing for forty years.' },
    skipping: { name: 'Skipping Stone', does: `Bright Note jumps ${P('skipping')} more times.`, line: 'Nine, once, with witnesses.' },
    descant: { name: 'Sunday Straw', does: 'Full chords heal you twice as much.', line: 'She wore it to three weddings. One was hers.' },
    banked: { name: 'Banked Fire', does: `Momentum waits ${P('banked')} seconds before it starts to fall.`, line: 'Cover the coals and they are still red at six.' },
    undertow: { name: 'Mill Race', does: 'Spinning drags people towards you.', line: 'A dog and a cow went in last year. The cow got out.' },
    twice: { name: 'Measure Once', does: `Headsman lands a second time for ${pc(P('twice'))} of the damage.`, line: 'Cut twice.' },
    redder: { name: 'Red to the Elbow', does: 'Blood Up lasts half as long again.', line: 'Mostly beetroot.' },
    tenor: { name: 'Tenor Bell', does: `Toll strikes twice. The second stroke does ${pc(P('tenor'))} of the damage.`, line: 'Heard in four parishes. Complaints from five.' },
    longer: { name: 'Longer Than It Looks', does: `While it whirls, the ball reaches ${P('longer')} metre further.`, line: 'Measured twice, and longer the second time.' },
    boy: { name: 'Master and Boy', does: `The last blow of the chain knocks everyone within ${P('boy')} metres off balance.`, line: 'The boy hits harder.' },
    closing: { name: 'Closing Time', does: 'After a kill your next heavy attack is fully loaded.', line: 'Everybody out.' },
    manners: { name: 'Good Manners', does: 'Stones that hit the whirling staff fly back at whoever threw them.', line: 'You return what you borrow.' },
    forty: { name: 'Page Forty', does: `Chapter sends out ${P('forty')} more pages.`, line: 'It was inside the cover the whole time.' },
    rabbits: { name: 'Three Rabbits', does: 'Bolts go straight through people.', line: 'He won a shilling and ate rabbit for a week.' },
    after: { name: 'After You', does: `When you turn a blow aside, nothing can hurt you for ${P('after') === 1 ? 'a second' : P('after') + ' seconds'}.`, line: 'Then after me.' },
    nobody: { name: 'Nobody There', does: 'Slip behind somebody, and for a second every blow is critical.', line: 'The door was open when they looked.' },
    timber: { name: 'Timber', does: `Anyone below ${pc(P('timber'))} of their health falls to a single blow. Leaders don't.`, line: 'You are supposed to shout first.' },
    straight: { name: 'Straight On', does: 'Charging with the spear costs no Momentum.', line: 'Not built for corners.' },
    birds: { name: 'Two Birds', does: 'A bolt that hits somebody flies on to the next person.', line: 'It took one stone, then they changed the rules.' },
    bees: { name: "The Beekeeper's Hat", does: 'Bees leave you alone and sting everyone else twice as hard.', line: 'They know the hat.' },
    cooper: { name: "Cooper's Grudge", does: 'Barrels burst twice as hard and further.', line: 'Thirty years of making barrels.' },
    third: { name: 'Late for Supper', does: 'You have one more dash.', line: 'Worn through at the toes. The heels are like new.' },
    notyet: { name: 'The Other Half', does: 'A blow that would put you down leaves you standing. Once, until you rest.', line: 'Five shillings and sixpence. You mean to collect it.' },
  } as Record<PowerId, { name: string; does: string; line: string }>,
};
