/** What the journal says about everybody you have met. Who they are, what they do, and what helps. */
import type { FoeKind } from '../moves';
import type { FolkId } from '../town';

/** one = in the middle of a sentence, for more than one of them */
export const FOE_MET: Record<FoeKind, { name: string; many: string; was: string; does: string; helps: string }> = {
  harvester: { name: 'Harvesters', many: 'harvesters', was: 'People from the farms. They went out to mow and never came in for supper.', does: 'They run at you with the scythe, and they like to come from the sides.', helps: 'Keep a wall or a cart behind you. When the blade goes up over the head it comes down straight, so one step to the side is enough.' },
  levy: { name: 'Levies', many: 'levies', was: 'Called up in the spring to guard a road. Nobody has sent them home.', does: 'They stand shoulder to shoulder, and their spears are longer than most swords.', helps: 'A heavy blow puts one on the ground and leaves a gap in the row. Go through it and take the rest from behind.' },
  birdscarer: { name: 'Birdscarers', many: 'birdscarers', was: 'Paid by the day to keep crows off the seed.', does: 'They sling stones from far away and run when you come close.', helps: 'Stones stop at walls and trees. If you can block at the last moment, the stone goes back to whoever threw it.' },
  binder: { name: 'Binders', many: 'binders', was: 'They tied sheaves. Now they tie whatever has fallen over.', does: 'They stay at the back and get the dead up again.', helps: 'See to them first. Or end the others with a heavy blow, then there is nothing left to tie.' },
  sackman: { name: 'Sackmen', many: 'sackmen', was: 'They carried the furniture out of Sixpenny and have kept going since.', does: 'The sack in front of them takes three quarters of every blow.', helps: 'Get round them. Heavy blows burst the sack, and for a moment nobody in the flour can see anything.' },
  scarecrow: { name: 'Scarecrows', many: 'scarecrows', was: 'Some of them are a coat and straw. Some of them have somebody inside.', does: 'They hang on their poles until you are close.', helps: 'Hit them while they are still hanging. That blow does double.' },
  beetle: { name: 'Crop beetles', many: 'crop beetles', was: 'They used to be as long as your thumb.', does: 'They come six at a time and nip.', helps: 'A heavy blow turns them on their backs. While they lie there, everything hurts them more.' },
  thresher: { name: 'Wat', many: 'Wat', was: 'The Thresher. He borrowed a hammer from Harm Akers in May, for an afternoon.', does: 'He turns on the spot with his flail and comes at you. When he is hurt he calls for help.', helps: 'Stay away until he stops turning. Then he is dizzy, and that is your turn.' },
  beadle: { name: 'Corvin Ott', many: 'the Beadle', was: 'The Beadle. He counted the tithe into the barn, one sheaf in ten.', does: 'While two of his levies stand he takes less than half. He sends them at you in a row, spears down, with one gap in it.', helps: 'See to the levies first. When the row comes, run for the gap.' },
  miller: { name: 'Joost Pask', many: 'the Miller', was: "The Miller, and Lene's father. His stone needed dressing in May.", does: 'He lets his millstone roll at you, and it comes back from walls.', helps: 'If the stone finds him on its way back, he is down for four seconds.' },
  queen: { name: 'The Old Queen', many: 'the Old Queen', was: 'She was under the chapel before there was a chapel.', does: 'She charges. She digs herself in and comes up where you stand.', helps: 'Stand in front of a pillar when she charges, and step aside. She gets stuck in it.' },
  reeve: { name: 'The Reeve of Kingsacre', many: 'the Reeve', was: 'He told Ansel every quarter day that the hinge wanted oil, and he paid Harm for the shoes a year ahead.', does: 'He brings in the last field and takes you for part of it.', helps: 'See to the barn, the mill and his ledger before you go to him.' },
  hound: { name: 'Hounds', many: 'hounds', was: "The king's hounds, forty of them. Nobody has whistled them in since the spring.", does: 'They go round you in threes and jump when you look the other way.', helps: 'Put your back against a tree. When one jumps, let it go past you and hit it when it lands.' },
  boar: { name: 'Boars', many: 'boars', was: 'They were always like this. There are only more of them.', does: 'It runs in a straight line until something stops it.', helps: 'Stand in front of a thick tree and step aside late. Afterwards it is dizzy.' },
  stag: { name: 'Stags', many: 'stags', was: 'Something with yellow flowers has grown into the antlers.', does: 'It sweeps wide, jumps over people and kicks whoever stands behind it.', helps: 'Stand beside it, at the shoulder. When it falls, get away from the flowers.' },
  beater: { name: 'Beaters', many: 'beaters', was: 'Paid sixpence a day to walk through the wood and make noise.', does: 'As long as they clap, the animals are faster and bolder. When none are left, they drive one out of the bushes.', helps: 'See to them first. Up close they only have a stick.' },
  poacher: { name: 'Poachers', many: 'poachers', was: 'They used to hide from the Huntmaster. Now they work for him.', does: 'They shoot from far away, sometimes with burning pitch, and leave a snare in front of their feet.', helps: 'Look at the ground before you run at them. Their own wire holds them as well.' },
  berner: { name: 'Konrad Haken', many: 'the Berner', was: 'The Berner. He fed forty hounds by hand and knew all their names.', does: 'He has a whip as long as a cart, a net, and more hounds every time he is hurt.', helps: 'The whip goes straight ahead. Come at him from the side and stay close.' },
  gaffer: { name: 'Old Gaffer', many: 'Old Gaffer', was: 'Eleven men have been after him. He still has two of their arrows.', does: 'He charges three times in a row.', helps: 'Only a thick tree stops him. Pick one before he starts.' },
  twelve: { name: 'The Twelve-Pointer', many: 'the Twelve-Pointer', was: 'Nobody was allowed to shoot him. The king liked to know that he was there.', does: 'When he bellows, flowers break out of the ground where you stand.', helps: 'Keep walking while he bellows. The rest of the time, stay at his shoulder.' },
  thrale: { name: 'Nan Thrale', many: 'Nan Thrale', was: 'She taught Perrin Lusk everything, and could get a ham out of a locked room.', does: 'She goes out of sight and comes back somewhere else, with three arrows on the string.', helps: 'Her own snares hold her. Let her come to you across one.' },
  huntmaster: { name: 'The Huntmaster', many: 'the Huntmaster', was: 'Evert Voss. He gives everything he hunts a count of twenty.', does: 'He picks one of you and hunts that one until somebody else takes the mark.', helps: 'See to the kennels, the high seats and the other horn before you go to him.' },
};
/** what you would tell somebody who asks who that is */
export const FOLK_MET: Record<FolkId, string> = {
  crewe: 'Pays wages at a table in front of the counting house. Writes everything down twice. The second copy goes to Lady Corrant.',
  harm: 'Lent his hammer to a friend in May. He has not said much about the friend.',
  nell: 'Came from Fenside with a trunk to open a shop. She can tell who sewed your coat, and she will.',
  grete: 'Her cures work and taste of it. You may stand on the chamomile.',
  jost: 'Sells maps of places he has never been to. The geese are right.',
  gerrit: 'Buys what people carry into town and sells it to people who walk out again. Do not ask about the hats.',
  alys: 'Came in from the barley farm to look for her husband John.',
  ansel: 'Opens the gate and closes it. Nobody has paid him since June. If the news is bad he tells people something else.',
  berta: 'Runs The Spare Horse. Wipe your boots. Do not hum.',
  rolf: "Knows the beginning and the end of The Miller's Other Daughter.",
  peck: 'Made every window in the great hall at Crownhold. One of them broke in the spring, and nobody will tell him how.',
  clem: 'Sweeps the square. Has already done this side.',
  sib: 'Washes at the leat. Says that it is cold.',
  edda: 'Fetches water. Her sister believes in the frog.',
  tam: 'Is waiting for the rain, in The Spare Horse.',
  ada: 'They carried her whole house out past her. She stayed, because the beans were on.',
  lene: 'Baked bread behind a barred door for two months. Now she does it with the door open.',
  ilse: 'Burns charcoal. Has not talked to her husband since the first of June, because one of them is always asleep.',
  bram: "Ilse's husband. Laughs in his sleep, they say. He watches the smoke from midnight to noon.",
  bette: 'Hid behind a broom from Sunday to Thursday. Sweeps very well now.',
  joss: 'Somebody called Wim owes him a spade.',
  hanne: 'Dug marl for weeks so that they would leave her alone. Looks at everybody\'s hands first.',
  orrin: 'One of nine at the gate. He guards the south side now. Nobody has tried it.',
  hob: 'Rode on the same cart as you. Two axes, one good knee, and money owing in every town on the road.',
  maud: 'Had twenty beds on the hill until the patients got up. If you bleed on her she takes it personally.',
  perrin: 'Has taken deer out of Hartwood for ten years. Was caught once.',
};
export const MET_TEXT = {
  tab: 'Met', west: 'Kingsacre', wood: 'Hartwood', folk: 'People', of: (n: number, m: number) => `${n} of ${m}`, none: 'You have not met anybody yet.', unknown: 'Not met yet', unknownLine: 'Nobody has told you about this one.',
  does: 'In a fight', helps: 'What helps', well: 'You know them well', bonus: (n: number) => `You do ${n}% more damage to them.`, more: (n: number) => (n === 1 ? 'Put down one more, and you will know.' : `Put down ${n} more, and you will know.`), count: (n: number, m: number) => (n < m ? `${n} of ${m} put down` : `${n} put down`), won: (n: number) => (n === 1 ? 'Beaten once' : `Beaten ${n} times`), not: 'Not beaten yet',
  at: (land: string) => `You will find them in ${land}.`, along: 'Walks with you.',
  told: (many: string) => `You know now what helps against ${many}. It is in your journal.`, known: (many: string, n: number) => `You know ${many} well. ${n}% more damage to them.`,
};
