/** Everything said, asked and written down in Harrow Cross. Rules in docs/WRITING.md: people are busy, they want something small, and nobody explains the plot. */
import { THANKS, type FindId, type FolkId, type Job, type MealId, type QuestId } from '../town';
import type { MateId } from '../mates';
import type { OfficerId } from '../duel';
import type { Story } from '../../sim/story';
import type { Rarity } from '../items';

/** what a line or an answer does. The engine is in sim/fight.ts */
export type Act = ['start', QuestId] | ['next', QuestId] | ['pick', QuestId, string] | ['gift', Rarity, 'weapon' | 'charm'] | ['open', 'smith' | 'gerrit' | 'dye' | 'window' | 'table'] | ['sleep'] | ['eat', MealId] | ['join' | 'come' | 'stay', MateId] | ['coins', number] | [/** the duel with him once more, over a mug */ 'tell', OfficerId];
export type Line = ['you' | FolkId, string];
/** the first one whose condition holds is what somebody says. Several `say` lists take turns */
export type Talk = { id: string; when?: (s: Story) => boolean; say: Line[] | Line[][]; acts?: Act[]; /** answers: what you say, what it does, what they say to that */ ask?: { t: string; acts?: Act[]; say?: Line[]; when?: (s: Story) => boolean }[] };
/** a question you may ask, once or as often as you like */
export type Ask = { t: string; say: Line[]; when?: (s: Story) => boolean };
export type Service = { t: string; act: Act; when?: (s: Story) => boolean };

const on = (q: QuestId, g: number) => (s: Story) => s.at[q]?.g === g, free = (q: QuestId) => (s: Story) => s.free(q), done = (q: QuestId, pick?: string) => (s: Story) => s.done.has(q) && (!pick || s.picks[q] === pick), turns = (who: FolkId, ...t: string[]): Line[][] => t.map((x) => [[who, x]]), along = (w: MateId) => (s: Story) => !!s.company?.is(w), left = (w: MateId) => (s: Story) => !s.company?.is(w);

export const FOLK_TEXT: Record<FolkId, { name: string; trade: string; talk: Talk[]; asks?: Ask[]; services?: Service[]; /** said to nobody in particular */ barks?: string[] }> = {
  crewe: {
    name: 'Tilman Crewe', trade: 'Clerk', barks: ['Next.', 'In ink, please.', 'Where is the other copy?'],
    talk: [
      { id: 'c7', when: (s) => on('ledger', 0)(s) && s.picks.ledger === 'died', say: [['crewe', 'Three from the infirmary. Died.'], ['crewe', 'That is the short form. The families get twelve shillings each, and I need the beds back.'], ['you', 'And if it said they were ill?'], ['crewe', "Then nobody gets anything and Maud keeps the beds. I didn't make the form."]], acts: [['next', 'ledger']] },
      { id: 'c8', when: on('ledger', 0), say: [['crewe', 'Three from the infirmary. Ill.'], ['crewe', "I can't pay the families for ill. But as long as somebody is ill there has to be an infirmary. Twenty beds and a nurse, until further notice."], ['you', 'Is that good?'], ['crewe', "It's twenty beds more than anybody else has got this year."]], acts: [['next', 'ledger']] },
      { id: 'c0', when: on('wages', 0), say: [['crewe', "Name, and what you're owed."], ['you', "Eleven shillings, for riding with a grain cart. I've had half."], ['crewe', 'So five and six. Do you have the waybill?'], ['you', 'The carter had it. He ran into Penny Orchard when they came at us.'], ['crewe', "Then that's where it is. No waybill, no wages. I'd have to write down why."]], acts: [['next', 'wages']] },
      { id: 'c1', when: on('wages', 1), say: [['crewe', "Penny Orchard. It's a folded sheet with a green seal. If it's wet, dry it first."]] },
      { id: 'c2', when: on('wages', 2), say: [['crewe', "There's honey on this."], ['you', 'There was honey on everything.'], ['crewe', 'Five shillings and sixpence. Sign there, and there for the copy.']], acts: [['next', 'wages']] },
      { id: 'c3', when: free('count'), say: [['crewe', "You came back out of those fields on your feet. That's rarer than you'd think."], ['you', 'How much?'], ['crewe', "Five shillings for a count. Who's still working out there, and how many together. If they have to lie down before you can count them, I won't ask."]], ask: [{ t: "I'll count them.", acts: [['start', 'count']], say: [['crewe', 'Groups, please. Single people go on another form.']] }, { t: 'Not today.' }] },
      { id: 'c4', when: on('count', 0), say: [['crewe', 'I have five lines to fill and an empty page. Take your time, but not all of it.']] },
      { id: 'c5', when: on('count', 1), say: [['crewe', 'Five. And all of them at work?'], ['you', 'Until I got there.'], ['crewe', "I'll put that they were busy. It goes to Lady Corrant tonight."], ['crewe', "Here's your five shillings, and something from the back room. Nobody has asked about it since spring."]], acts: [['next', 'count']] },
      { id: 'c9', when: free('reeve'), say: [['crewe', 'Lady Corrant has answered. In one afternoon. I had the seal checked.'], ['you', 'What does she want?'], ['crewe', "The Reeve of Kingsacre stopped. He's still bringing in the harvest, and she can't close the books on Kingsacre until it's in."], ['crewe', "Ten shillings. I've never been allowed to write ten before."]], ask: [{ t: 'Where is he?', acts: [['start', 'reeve']], say: [['crewe', "On the Long Acre. It's the last field he has. You go through the Old Tollgate, at the north end of the road."], ['crewe', "Take somebody with you. He used to lift the back end of a cart to look underneath."]] }, { t: 'Not for ten shillings.', say: [['crewe', "I'll leave the line empty, then. For now."]] }] },
      { id: 'c10', when: on('reeve', 0), say: turns('crewe', "Through the Old Tollgate. If he asks whether you've come for the harvest, you haven't.", "He wrote a very neat hand. I keep looking at his letter.") },
      { id: 'c11', when: on('reeve', 1), say: [['you', "It's done. He sat down."], ['crewe', 'Did he say anything?'], ['you', "He asked if it was all in. Then he said to send them home."], ['crewe', "That's one line more than I got in his letter."], ['you', 'This was in his chest.'], ['crewe', "Please don't put it on the papers."], ['crewe', "I've no form for that. You'd better carry it until Lady Corrant says where it goes. Ten shillings, sign there."]], acts: [['next', 'reeve']] },
      { id: 'c12', when: done('reeve'), say: turns('crewe', "Lady Corrant wants to know if the thing is warm. I've put yes. Is that right?", "I've crossed out the Reeve. There was a lot of dust on that page.", "The others are still out there. Nobody has told them that he's stopped, and I don't know who is supposed to.") },
      { id: 'c6', say: turns('crewe', "No answer from Lady Corrant yet. You'll hear it before I've folded it up again.", "If it's about wages, everybody's are late. Mine too.", 'The board on the square is mine as well. I pay by the notice.') },
    ],
    asks: [
      { t: 'Who is Lady Corrant?', say: [['crewe', "The Chancellor. The king's dead and his daughter can't be found, so somebody has to sign things. She signs her own name. People don't like it, but it's quicker."]] },
      { t: "What's wrong with them out there?", say: [['crewe', "They went to work one morning and stayed there. They don't eat and they don't answer letters. I had to add a column."]] },
      { t: 'When did it start?', say: [['crewe', 'The week after the funeral. The Reeve of Kingsacre was the last officer who wrote back. His letter was a list of fields.']] },
    ],
  },
  harm: {
    name: 'Harm Akers', trade: 'Smith', barks: ['Hold that. No, the cold end.', 'Mind the sparks.'],
    talk: [
      { id: 'h0', when: free('hammer'), say: [['harm', "Forge is cold. I can't help you."], ['you', "You've got an anvil."], ['harm', "I've got an anvil. My hammer's at the Threshing Floor. I lent it to Wat for an afternoon, in May."], ['you', "He's still using it."], ['harm', "I know. When the wind's right I can hear it."]], ask: [{ t: "I'll get it back.", acts: [['start', 'hammer']], say: [['harm', "He won't hand it over. He's big, and he doesn't look round when you call."]] }, { t: 'He looks busy.' }] },
      { id: 'h1', when: on('hammer', 0), say: [['harm', "North of here, past the barley. You'll hear him before you see him."]] },
      { id: 'h2', when: on('hammer', 1), say: [['harm', "That's it. He's split the haft."], ['you', 'He hit me with it.'], ['harm', "It's a good hammer."], ['harm', 'Right. Let me get the fire up, and then show me what you carry.']], acts: [['next', 'hammer']] },
      { id: 'h3', say: turns('harm', 'What have you bent?', 'Everything you bring me has the same dent in it.', "If it's too hot to hold, it's nearly done.") },
    ],
    services: [{ t: 'Have a look at my gear.', act: ['open', 'smith'], when: done('hammer') }],
    asks: [{ t: 'The Reeve is dead.', when: done('reeve'), say: [['harm', 'He had his horses shod in advance. Paid for the whole year, every January.'], ['harm', "I've still got four shoes here with his name on them."]] }, { t: 'Did you know Wat well?', say: [['harm', 'Every August since we were boys. He never stopped until somebody called him in for supper.']] }, { t: 'What do you need scrap for?', when: done('hammer'), say: [['harm', "Good iron doesn't grow. Bring me what you'd sell for a penny, I'll take it apart, and it goes into something better."]] }],
  },
  nell: {
    name: 'Nell Tabb', trade: 'Tailor', barks: ['Arms up. Higher.', 'Who sewed this?'],
    talk: [
      { id: 'n0', when: free('cloth'), say: [['nell', "I've come to open a tailor's. That's the shop, I'm sitting on it."], ['you', 'Where are the clothes?'], ['nell', 'At the Old Tollgate. They took a whole bale off me because I was twopence short.'], ['you', 'The people at the tollgate are hollow.'], ['nell', 'They were no different before.']], ask: [{ t: "I'll get your cloth.", acts: [['start', 'cloth']], say: [['nell', "It's blue, and it's heavier than it looks."]] }, { t: 'Twopence is twopence.' }] },
      { id: 'n1', when: on('cloth', 0), say: [['nell', "The Old Tollgate, at the north end of the road. They'll have put it somewhere dry. They're like that."]] },
      { id: 'n2', when: on('cloth', 1), say: [['nell', "That's it. That's the good blue."], ['you', "There's a hole in it."], ['nell', "There's one in your coat as well. I'm taking the house by the west lane. Come round and I'll see to both."]], acts: [['next', 'cloth']] },
      { id: 'n3', say: turns('nell', 'Stand up straight.', 'That colour was a decision, was it?', "Mind the vats. That's a week of blue.") },
    ],
    services: [{ t: 'Change how I look.', act: ['open', 'dye'], when: done('cloth') }],
    asks: [{ t: 'How is business?', when: done('cloth'), say: [['nell', 'Two shirts and a shroud. I let the shroud go cheap.']] }, { t: 'Where are you from?', say: [['nell', "Fenside. It's wet there and everybody wears brown. I stuck it out for thirty years."]] }],
  },
  grete: {
    name: 'Grete Moss', trade: 'Herbs', barks: ['Not that one. That one is for feet.', 'Sit down before you fall down.'],
    talk: [
      { id: 'g0', when: free('wax'), say: [['grete', "You're standing on my chamomile."], ['you', 'Sorry.'], ['grete', "It likes it. What's in that flask of yours?"], ['you', 'Something red.'], ['grete', "Vinegar and beetroot. Bring me three honeycombs from Penny Orchard and three bunches of bogbean from Goose Pond, and I'll fill it with something that works."]], ask: [{ t: 'Bees and a bog. Fine.', acts: [['start', 'wax']], say: [['grete', "Walk slowly near the hives. They're only bees."]] }, { t: 'I like beetroot.' }] },
      { id: 'g1', when: on('wax', 0), say: [['grete', 'The combs first. Three, from the hives in Penny Orchard.']] },
      { id: 'g2', when: on('wax', 1), say: [['grete', "Now the bogbean. White flowers, right at the water's edge. The geese will say it's theirs."]] },
      { id: 'g3', when: on('wax', 2), say: [['grete', 'Good. Drink this.'], ['you', "That's horrible."], ['grete', "Then it's right. Your flasks are full of it, and I'll see that they stay full."]], acts: [['next', 'wax']] },
      { id: 'g4', say: turns('grete', "Drink it early. People wait until they're on the floor and then they can't get the cork out.", "The chamomile's come up again. You may stand on it.", 'If your knee hurts, it will rain. If both do, you are getting old.') },
    ],
    asks: [{ t: 'What are the gold flowers?', say: [['grete', "Crownwort. We used to bring it indoors for luck. My mother had it over the cradle. I've burned all of mine."]] }, { t: 'Can you cure them?', say: [['grete', 'I had one in the back room for nine days, a boy from the mill. I gave him everything on that table. On the tenth day he got up and went to work.']] }],
  },
  jost: {
    name: 'Jost Weir', trade: 'Maps', barks: ['Maps. Almost all of it is true.', 'Eightpence. Sevenpence.'],
    talk: [
      { id: 'j0', when: free('map'), say: [['jost', 'Map of Kingsacre. Eightpence.'], ['you', "It's a road and a drawing of a cow."], ['jost', "That's the part I'm sure of. I've not been out there. If somebody walked round all six places and told me what's there, I could sell a better one."]], ask: [{ t: "I'll have a look round.", acts: [['start', 'map']], say: [['jost', 'All six, mind. People complain about gaps.']] }, { t: "It's a good cow." }] },
      { id: 'j1', when: on('map', 0), say: [['jost', "Not yet? The tollgate's in the north, the candles on the hill, the threshing floor you can hear. The barley, the orchard and the pond I'd have to ask somebody about."]] },
      { id: 'j2', when: on('map', 1), say: [['jost', "Slower. What's at the pond?"], ['you', 'Geese.'], ['jost', 'How many?'], ['you', 'Five.'], ['jost', "Nobody pays for five geese. I'll put seven."], ['jost', "Here's your share. And give me your own map, I'll mark the chests on it. Where people hide things I know without going there."]], acts: [['next', 'map']] },
      { id: 'j3', say: turns('jost', 'Seven geese. Not one complaint.', "I'm told the cow has moved.", 'Do you know how to draw a hill? Everybody says mine are puddings.') },
    ],
    asks: [{ t: 'Have you never left town?', say: [['jost', 'I went to Crownhold once. There was a crowd and I lost a shoe.']] }],
  },
  gerrit: {
    name: 'Gerrit Pole', trade: 'Arms and boots', barks: ['Boots. Two of each.', 'Lovely edge on that one.'],
    talk: [{ id: 'p0', when: (s) => !s.heard.has('p0'), say: [['gerrit', 'Blades, boots, hats. No questions about the hats.']] }, { id: 'p1', say: turns('gerrit', 'All of it has only been used once.', "That one belonged to a gentleman. He isn't asking for it back.", "I buy as well. I'll say a price, and you can be angry afterwards.") }],
    services: [{ t: "Show me what you've got.", act: ['open', 'gerrit'] }], asks: [{ t: 'Where do you get all this?', say: [['gerrit', 'People walk out of town with it and other people walk back in with it. I stand in the middle.']] }],
  },
  alys: {
    name: 'Alys Marsh', trade: 'From the barley farm',
    talk: [
      { id: 'a0', when: free('marsh'), say: [['alys', 'Are you going out past the barley?'], ['you', 'I might be.'], ['alys', "My husband's in it. John. He went to cut the top field, and that was five weeks ago."], ['alys', "He has a straw hat with a red band. If you bring me the hat, I'll know."]], ask: [{ t: "I'll look for him.", acts: [['start', 'marsh']], say: [['alys', "He'll be in the row nearest the road. He always starts there."]] }, { t: "I can't promise that." }] },
      { id: 'a1', when: on('marsh', 0), say: [['alys', "A straw hat with a red band. He'll be wearing it. He burns."]] },
      { id: 'a2', when: on('marsh', 1), say: [['alys', "That's his. I sewed the band back on at Easter."]], ask: [
        { t: 'He was still cutting.', acts: [['pick', 'marsh', 'work'], ['next', 'marsh']], say: [['alys', "He would be. He couldn't leave a row half done, not for dinner and not for me."], ['alys', "This was his brother's. It's been under our bed for nine years. Take it."]] },
        { t: "He's dead, Alys. I did it.", acts: [['pick', 'marsh', 'told'], ['next', 'marsh']], say: [['alys', 'Yes. I thought it would be somebody like you.'], ['alys', "Ansel told me he'd gone to the coast. Thank you for not saying that."], ['alys', "This was his brother's. It's been under our bed for nine years. Take it."]] },
        { t: 'I only found the hat.', acts: [['pick', 'marsh', 'lied'], ['next', 'marsh']], say: [['alys', 'Then he might have put it down somewhere.'], ['alys', "Take this, it was his brother's. I'll wait here a bit longer."]] }] },
      { id: 'a3', when: done('marsh', 'lied'), say: turns('alys', "If he's put his hat down, he'll be getting burnt.", 'You can see the road from here. As far as the bend.') },
      { id: 'a4', say: turns('alys', 'The house was empty, so I asked. It has a good line for washing.', "I've hung his shirts out. They were clean already.") },
    ],
  },
  ansel: {
    name: 'Ansel Rook', trade: 'Gate',
    talk: [{ id: 'w0', say: [[['ansel', 'The ones with the slings first, then the spears. I watch a lot of people do it the other way round.']], [['ansel', "There's one that stands at the back and gets the others up again. See to that one."]], [['ansel', "If they've gone back to work you can walk past them. Slowly."]], [['ansel', "Nobody's paid me since June. But somebody has to open the gate."]]] }],
    asks: [{ t: 'Have you heard about the Reeve?', when: done('reeve'), say: [['ansel', "He came through here every quarter day and always said the hinge wanted oil."], ['ansel', 'I did it this morning.']] }, { t: 'Do they ever come here?', say: [['ansel', "One did. She walked in with a rake, raked the square, and walked out again. I held the gate for her."]] }, { t: 'What did you tell Alys?', when: (s) => !s.done.has('marsh'), say: [['ansel', 'That he went to the coast. She asked me every day. You try it.']] }],
  },
  berta: {
    name: 'Berta Dunn', trade: 'The Spare Horse', barks: ['Who had the beef?', 'Not on the table.', 'That chair is taken.'],
    talk: [
      { id: 'b4', when: on('slate', 0), say: [['you', 'I know somebody with a hat.'], ['berta', 'So do I. Five shillings and a ham. He said the ham was for his mother.']], ask: [
        { t: 'Five shillings. Here.', when: (s) => s.purse() >= THANKS.slate, acts: [['pick', 'slate', 'paid'], ['coins', -THANKS.slate], ['next', 'slate']], say: [['berta', "That's the money. I'll let him off the ham, I've met his mother."]] },
        { t: 'Let him wash up for it.', acts: [['pick', 'slate', 'dishes'], ['next', 'slate']], say: [['berta', 'Every plate in the house. Then the pots.'], ['berta', "You pay half for your meals from now on. I'm in a good mood all of a sudden."]] }, { t: 'I was only saying.' }] },
      { id: 'b1', when: (s) => on('lute', 1)(s), say: [['berta', 'Is that what I think it is?'], ['you', "It's Rolf's."], ['berta', "Put it in the fire and you'll eat here for nothing as long as I have a pot."]], ask: [{ t: 'Into the fire with it.', acts: [['pick', 'lute', 'berta'], ['next', 'lute']], say: [['berta', "Listen to that. It's the first time it's been in tune."]] }, { t: "I'll think about it." }] },
      { id: 'b0', when: (s) => !s.heard.has('b0'), say: [['berta', 'Boots.'], ['you', 'What about them?'], ['berta', "Wipe them. I've had four guests since the funeral and three of them were mostly field."]] },
      { id: 'b5', when: (s) => !!s.beaten.reeve && !s.heard.has('b5'), say: [['berta', 'Is it true that he just sat down?'], ['you', 'Not straight away.'], ['berta', "Then tell it properly. There are nine people in here who haven't had a story since the funeral."]] },
      { id: 'b2', when: done('lute', 'rolf'), say: turns('berta', "He's been at it since noon. I've counted two notes he gets right.", 'You brought it back. I know it was you.', "Soup's hot. The beef was hot at noon.") },
      { id: 'b3', say: turns('berta', 'Sit down or order something. You can do both.', "Soup's hot. The beef was hot at noon.", 'Somebody asked if we have music. I said no, thank God.') },
    ],
    services: [{ t: 'Tell them how it went with the Reeve.', act: ['tell', 'reeve'], when: (s) => !!s.beaten.reeve }, { t: 'Something to eat.', act: ['open', 'table'] }, { t: 'A bed until morning.', act: ['sleep'] }],
    asks: [{ t: 'Why The Spare Horse?', say: [['berta', 'My father bet the inn on a horse and lost. He had another horse, so he bet that one, and won the inn back.']] }, { t: "It's quiet in here.", say: [['berta', "It was full every quarter day. Half of them are out in the barley now. I've left their chairs where they were."]] }],
  },
  rolf: {
    name: 'Rolf Piper', trade: 'Music', barks: ['La, la, something, shore.', 'It goes up here. No.'],
    talk: [
      { id: 'r0', when: free('lute'), say: [['rolf', "I'd play you something, but I've mislaid the lute."], ['you', 'Where?'], ['rolf', "Three Candles. I was playing to the people there. They didn't say a word against it, which was new. Then they came closer."]], ask: [{ t: "I'll fetch it.", acts: [['start', 'lute']], say: [['rolf', 'I put it down by the stones. Quite fast.']] }, { t: "Perhaps it's happier there." }] },
      { id: 'r1', when: on('lute', 0), say: [['rolf', 'Three Candles, on the hill in the north west. By the stones. It has a ribbon on it.']] },
      { id: 'r2', when: on('lute', 1), say: [['rolf', "You've got it! Did anybody play it?"]], ask: [{ t: 'Here. Play something.', acts: [['pick', 'lute', 'rolf'], ['next', 'lute'], ['gift', 2, 'charm']], say: [['rolf', "This is The Miller's Other Daughter. I've nearly got the middle part."], ['rolf', 'And take this. A man threw it at me in Crownhold, so it must be worth something.']] }, { t: 'I still need it for a moment.' }] },
      { id: 'r3', when: done('lute', 'berta'), say: turns('rolf', "It wasn't there? Then somebody has it. I hope they practise.", "I'm thinking of taking up the drum.") },
      { id: 'r4', say: turns('rolf', 'That was the middle part. It wants another week.', "They've started humming it. Tam did, just now.") },
    ],
  },
  peck: {
    name: 'Peck Lorimer', trade: 'Glazier',
    talk: [{ id: 'k0', when: (s) => !s.heard.has('k0'), say: [['peck', 'That window of yours. Who set it?'], ['you', 'I did.'], ['peck', "I can see that. If you want it done over, I'll have every pane out, washed and back in the box by supper. You set them again yourself."]] }, { id: 'k1', say: turns('peck', 'Never set a pane when you are angry.', "It's all in the putty.", 'Lead gets tired. So do I.') }],
    services: [{ t: 'Take my window apart.', act: ['open', 'window'] }], asks: [{ t: 'Do you get much work?', say: [['peck', "Every window in the great hall at Crownhold is mine. There was one out in the spring and they sent for me. Since the funeral nobody sends, and it's still out."]] }],
  },
  // ---------- the two who come along
  hob: {
    name: 'Hob Tanner', trade: 'Carter', barks: ['Picking apples. Only picking apples.', 'Lovely apples.'],
    talk: [
      { id: 'hb0', when: (s) => s.free('apples') && s.down('orchard'), say: [['hob', 'Are they done?'], ['you', "They're done. You're the carter. You ran."], ['hob', "I ran well. Then there were more of them in here, so I picked up a basket. They leave you be as long as you work."], ['hob', "I've been picking the same tree since Tuesday."], ['hob', "I've got two axes and one good knee. I'll walk with you. I don't want to be in here when they get up again."]], acts: [['start', 'apples'], ['next', 'apples'], ['join', 'hob']] },
      { id: 'hb1', when: free('apples'), say: [['hob', "Don't look at me. I'm picking apples."], ['you', "You're the carter. You ran."], ['hob', "I ran well. Then there were more of them in here, so I picked up a basket. They leave you be as long as you work."], ['you', 'Since when?'], ['hob', 'Tuesday.']], ask: [{ t: "Stay there. I'll see to them.", acts: [['start', 'apples']], say: [['hob', 'The one with the sling first. He got me in the ear.']] }, { t: 'You look busy.' }] },
      { id: 'hb2', when: on('apples', 0), say: turns('hob', "Still picking. I'll shout if one of them gets up behind you.", 'They are over there, by the ladder. I would know that ladder anywhere now.') },
      { id: 'hb3', when: (s) => on('apples', 1)(s) && on('wages', 1)(s), say: [['hob', 'Is that all of them?'], ['you', "That's all of them. Where's my waybill?"], ['hob', "Under the trees somewhere. I was eating off it."], ['hob', "I've got two axes and one good knee. I'll walk with you. I don't want to be in here when they get up again."]], acts: [['next', 'apples'], ['join', 'hob']] },
      { id: 'hb4', when: on('apples', 1), say: [['hob', 'Is that all of them?'], ['you', "That's all of them."], ['hob', "Three days, and I didn't get one ripe one."], ['hob', "I've got two axes and one good knee. I'll walk with you. I don't want to be in here when they get up again."]], acts: [['next', 'apples'], ['join', 'hob']] },
      // the first evening
      { id: 'hb5', when: free('slate'), say: [['hob', "Sit so that Berta can't see me. More to the left."], ['you', 'What did you do?'], ['hob', "Ate. Two years ago, for about a month. There's a slate behind the bar with my name on it, and she keeps looking at my hat."]], ask: [{ t: "I'll talk to her.", acts: [['start', 'slate']], say: [['hob', "Don't say it's me. Say you know somebody with a hat."]] }, { t: "That's between you and Berta." }] },
      { id: 'hb6', when: on('slate', 0), say: [['hob', "She's been wiping that one mug since we came in."]] },
      { id: 'hb7', when: (s) => on('slate', 1)(s) && s.picks.slate === 'paid', say: [['hob', 'You paid it? All of it?'], ['you', 'Five shillings.'], ['hob', "Nobody's done that before. What happens now? Do I owe you, or does it stop?"], ['you', 'It stops.'], ['hob', "I'll keep my eyes open for you anyway. You walk past a lot."]], acts: [['next', 'slate']] },
      { id: 'hb8', when: on('slate', 1), say: [['hob', 'Four hundred plates. My hands look like my grandmother.'], ['you', 'Are you even?'], ['hob', "We're even. She said I can wear the hat in here again. I'd never taken it off, but she's never said it before."]], acts: [['next', 'slate']] },
      { id: 'hb9', when: left('hob'), say: turns('hob', "I'm not moping. I'm sitting.", "I counted. You've been gone since breakfast.", 'Berta let me carry a barrel. I think we are friends now.') },
      { id: 'hb10', say: turns('hob', "Ten minutes. Then the knee's cold and I'm no use to anybody.", "Don't have the beef.", 'That man in the corner has been humming since we sat down.', "If anybody comes in and asks for a Tanner, I'm your uncle.") },
    ],
    services: [{ t: 'Come along again.', act: ['come', 'hob'], when: (s) => done('apples')(s) && left('hob')(s) }, { t: 'Stay here for now.', act: ['stay', 'hob'], when: along('hob') }],
    asks: [
      { t: 'What happened on the cart?', when: done('apples'), say: [['hob', 'You were asleep. Old Dunstan was walking in front with the mule. He stopped to say good morning to a man he had known for thirty years, and the man had a scythe.'], ['hob', "I didn't run straight away. I looked for him first."]] },
      { t: "What's wrong with your knee?", when: done('apples'), say: [['hob', "I fell off a roof in Fenside. It wasn't my roof, and it was dark."]] },
      { t: 'Where did you learn to use two axes?', when: done('apples'), say: [['hob', "Chopping wood. If you've got two, people think you know what you're doing. Most of them go home."]] },
    ],
  },
  maud: {
    name: 'Maud Pell', trade: 'Infirmary', barks: ['Stand up straight, Tobias. Look at him.', 'I can see you from here, you know.'],
    talk: [
      { id: 'md0', when: free('tags'), say: [['maud', "Move over. You're in front of the tall one."], ['you', 'You know them?'], ['maud', "I ran the infirmary on this hill. Twenty beds. One night in May they all got up with the bandages still on, and I couldn't hold the door."], ['maud', "Every one of them has a tag on the wrist, in my writing. I want them back before the rain gets at the ink."]], ask: [{ t: "I'll get them for you.", acts: [['start', 'tags']], say: [['maud', 'The one with the needle first. She gets the others up again. She was my best nurse, damn it, and she still is.']] }, { t: 'Not now.' }] },
      { id: 'md1', when: on('tags', 0), say: [['maud', "Three tags. They'll be lying about where the people are. If you can't read one, that's my fault. I was tired."]] },
      { id: 'md2', when: on('tags', 1), say: [['maud', 'Give them here. Tobias Hale, broken arm. Anna Reek, there was nothing wrong with her, she liked the soup.'], ['you', 'And that one?'], ['maud', "Jonas. I don't know what he had. He wouldn't let anybody look."], ['maud', "Right. I've got no patients, and you've got a hole in your sleeve and a cut under it. I'm coming with you."]], acts: [['next', 'tags'], ['join', 'maud']] },
      { id: 'md3', when: (s) => !s.done.has('apples'), say: turns('maud', "There's a man up a tree in Penny Orchard who's been picking the same apple since Tuesday. Get him down first. I'll need somebody to carry things.", "I'm not talking to them. I'm talking to you. Penny Orchard, the man with the hat.") },
      // the first evening
      { id: 'md4', when: free('ledger'), say: [['maud', 'Crewe sent me a form. For the three from the hill.'], ['you', 'What does he want to know?'], ['maud', "Name, age, cause. I've been looking at cause since breakfast. What would you put?"]], ask: [{ t: 'That they died.', acts: [['start', 'ledger'], ['pick', 'ledger', 'died']], say: [['maud', "Died. It's a short word, I'll give you that."], ['maud', "Take it to him, will you? If I go I'll say something."]] }, { t: 'That they were ill.', acts: [['start', 'ledger'], ['pick', 'ledger', 'ill']], say: [['maud', 'They were, too. All right. He can come up here and argue.'], ['maud', "Take it to him, will you? If I go I'll say something."]] }, { t: "I don't know, Maud.", say: [['maud', 'No. Ask me again tomorrow, then.']] }] },
      { id: 'md5', when: on('ledger', 0), say: [['maud', "Crewe's at his desk in front of the counting house. He'll want it in ink. It is in ink."]] },
      { id: 'md6', when: (s) => on('ledger', 1)(s) && s.picks.ledger === 'died', say: [['maud', 'Twelve shillings each. I wrote the letters while you were gone. I put that it was quick.'], ['you', 'It was.'], ['maud', "You weren't there in May. But thank you."], ['maud', "This was Anna's. Her sister says she doesn't want it in the house."]], acts: [['next', 'ledger'], ['gift', 2, 'charm']] },
      { id: 'md7', when: on('ledger', 1), say: [['maud', 'Twenty beds, until further notice?'], ['you', 'And a nurse.'], ['maud', "Then I've still got an infirmary. There's just nobody in it."], ['maud', "I'll have Grete's draught out of the stores, if it's mine to give. Hold out your flask."]], acts: [['next', 'ledger']] },
      { id: 'md8', when: left('maud'), say: turns('maud', "I've looked at everybody in here twice. They hide when I come down the stairs.", 'You look thin. Who cooked?', "Go on, then. I've got my knitting, and I hate knitting.") },
      { id: 'md9', say: turns('maud', 'Boots off. If you have to ask why, have a look at them.', "I've seen to Tam's back. He'd have had to stand up otherwise.", 'Berta waters the beer. Good. Somebody has to.') },
    ],
    services: [{ t: 'Come along again.', act: ['come', 'maud'], when: (s) => done('tags')(s) && left('maud')(s) }, { t: 'Stay here for now.', act: ['stay', 'maud'], when: along('maud') }],
    asks: [
      { t: 'Is it catching?', say: [['maud', "I washed forty of them with these hands. If it was catching I'd be out there with a rake."]] },
      { t: 'What is it that you sing?', when: done('tags'), say: [['maud', "What my mother sang when she gutted fish. It isn't decent, but it keeps time."]] },
      { t: 'Do you ever pray for them?', when: done('tags'), say: [['maud', "I change the sheets. The people who prayed went home at six."]] },
    ],
  },
  clem: { name: 'Clem', trade: 'Sweeping', talk: [], barks: ['Leaves. In July.', 'I did this side already.', 'Lift your feet.'] },
  sib: { name: 'Sib', trade: 'Washing', talk: [], barks: ['This is never coming out.', "It's cold today, the leat.", 'Whose are these?'] },
  edda: { name: 'Edda', trade: 'Water', talk: [], barks: ['Mind, it is wet there.', 'My sister swears there is a frog in it.', 'Two more and I am done.'] },
  tam: { name: 'Tam', trade: 'Waiting', talk: [], barks: ['Same again, Berta.', 'I am only waiting for the rain.', 'He hums it wrong as well.'] },
};

/** quests: name, and for every goal [what to do, where and why] */
export const QUEST_TEXT: Record<QuestId, { name: string; goals: [string, string][]; end: string }> = {
  wages: { name: 'Eleven Shillings', goals: [['See the clerk in Harrow Cross', "Half your wages are still owing. The clerk sits outside the counting house in Harrow Cross. Take the road south, past Hob's cart."], ['Find the waybill in Penny Orchard', 'No waybill, no wages. The carter lost it when he ran into Penny Orchard, west of the road in Kingsacre.'], ['Take the waybill to Tilman Crewe', 'You have the waybill. The clerk is at his desk outside the counting house in Harrow Cross.']], end: 'You had your other half, less the time it took.' },
  reeve: { name: 'All In', goals: [['Stop the Reeve on the Long Acre', "He is bringing in the last field in Kingsacre. Go through the Old Tollgate at the north end of the road. Take whoever will come."], ['Tell Tilman Crewe', 'The harvest is in. The clerk is at his desk in Harrow Cross, and he will want to write it down.']], end: 'The Reeve sat down. You carry what was in his chest.' },
  count: { name: 'A Count of Heads', goals: [['Put down groups in Kingsacre', 'The clerk pays five shillings to know how many are still working in Kingsacre. Put down five groups, any five.'], ['Tell Tilman Crewe', 'Five groups counted. The clerk wants to hear it at his desk in Harrow Cross.']], end: 'Five groups, all busy. The list went to Lady Corrant.' },
  apples: { name: 'Since Tuesday', goals: [['Clear Penny Orchard', "The carter from your cart is hiding in Penny Orchard, west of the road in Kingsacre. Put down the group there so that he can stop picking apples."], ['Talk to Hob Tanner', 'The orchard is clear. Hob is by his tree in the north east corner.']], end: 'Hob Tanner came down from his tree and walks with you.' },
  tags: { name: 'Three Tags', goals: [['Find three tags at Three Candles', 'Maud Pell tied them on her patients. Clear the hill in the north west of Kingsacre and pick up what they dropped.'], ['Take the tags to Maud Pell', 'Maud is standing by the track, east of Three Candles.']], end: 'Maud Pell has her tags, and nobody left to look after but you.' },
  slate: { name: 'Five Shillings and a Ham', goals: [['Talk to Berta Dunn', 'Hob owes Berta money and is hiding behind his mug. She is at the bar in The Spare Horse.'], ['Tell Hob how it went', 'He is at his table in The Spare Horse.']], end: 'Hob does not owe Berta anything. The ham is forgiven.' },
  ledger: { name: 'Cause', goals: [["Take Maud's form to Tilman Crewe", 'The clerk needs a cause for the three from the infirmary. He is at his desk in Harrow Cross.'], ['Tell Maud what he said', 'She is at her table in The Spare Horse.']], end: 'The form has gone to Crownhold in two copies.' },
  hammer: { name: 'Lent in May', goals: [["Get Harm's hammer back from Wat", 'Wat the Thresher has it, at the Threshing Floor in the north east of Kingsacre. He will not hand it over.'], ['Take the hammer to Harm Akers', 'The smith is at his forge on the north side of the square in Harrow Cross.']], end: 'Harm has his hammer. The forge is lit.' },
  cloth: { name: 'Twopence Short', goals: [["Fetch Nell's cloth from the Old Tollgate", 'They kept a bale of blue cloth for want of twopence. The Old Tollgate is at the north end of the road in Kingsacre. Clear it first.'], ['Take the cloth to Nell Tabb', 'Nell is waiting inside the north gate of Harrow Cross, on her trunk.']], end: 'Nell has opened shop in the house by the west lane.' },
  wax: { name: 'Bees and Bogbean', goals: [['Take honeycombs from Penny Orchard', 'Three combs, one near each group of hives in Penny Orchard.'], ['Pick bogbean at Goose Pond', "Three bunches. White flowers at the water's edge, all round Goose Pond."], ['Take it all to Grete Moss', 'Grete is at her table in the garden, south west of the square in Harrow Cross.']], end: 'Grete keeps your flasks filled. It tastes horrible.' },
  marsh: { name: 'The Red Band', goals: [["Find John Marsh's hat in Marsh's Barley", 'A straw hat with a red band. John is with the reapers in the barley, east of the road in Kingsacre.'], ['Take the hat to Alys Marsh', 'Alys is waiting inside the north gate of Harrow Cross.']], end: 'Alys has the hat.' },
  map: { name: 'Seven Geese', goals: [['See all six places in Kingsacre', 'Jost wants to know what is there: the Old Tollgate, the Threshing Floor, the barley, the orchard, the pond and the candles.'], ['Tell Jost Weir what you saw', 'Jost has his table on the south side of the square in Harrow Cross.']], end: 'Jost marked the chests on your map.' },
  lute: { name: 'The Middle Part', goals: [["Find Rolf's lute at Three Candles", 'He put it down by the stones on the hill, in the north west of Kingsacre.'], ['Give the lute to Rolf, or to Berta', 'Both of them are in The Spare Horse. Only one of them wants to hear it.']], end: 'The matter of the lute is settled.' },
};
export const FIND_TEXT: Record<FindId, string> = { waybill: 'Pick up the waybill', hammer: "Pick up Harm's hammer", comb: 'Take the honeycomb', bogbean: 'Pick the bogbean', bale: 'Take the bale of cloth', lute: 'Pick up the lute', hat: 'Pick up the hat', tag: 'Pick up the tag' };
export const PICK_END: Record<string, string> = { 'marsh.work': 'Alys has the hat. You told her he was still cutting.', 'marsh.told': 'Alys has the hat. You told her the truth.', 'marsh.lied': 'Alys has the hat, and is still waiting at the gate.', 'lute.rolf': 'Rolf has his lute. Berta is not pleased.', 'lute.berta': 'It burned well. You eat for nothing at The Spare Horse.', 'slate.paid': 'You paid what Hob owed. He keeps his eyes open for you.', 'slate.dishes': 'Hob washed four hundred plates. You pay half for your meals.', 'ledger.died': 'Three people died of it, on paper too. The families have their money.', 'ledger.ill': 'They were ill. Maud keeps her twenty beds, and your flasks are better for it.' };

const pence = (n: number) => (n === 1 ? '1 penny' : `${n} pence`);
export const TOWN_TEXT = {
  land: { kingsacre: ['Kingsacre', 'The west fields'], cross: ['Harrow Cross', 'It has a wall, on one side.'], horse: ['The Spare Horse', 'Beds and soup.'], acre: ['The Long Acre', 'The last barley in Kingsacre'] } as Record<'kingsacre' | 'cross' | 'horse' | 'acre', [string, string]>,
  talk: (n: string) => `Talk to ${n}`, board: 'Read the board', box: 'Open your box', sleep: 'Go up and rest', lair: { reeve: 'Go through to the Long Acre' } as Record<OfficerId, string>, lairBusy: 'Not while they are after you', bye: 'That is all.', more: 'Go on', skip: 'Skip', asked: 'Asked before', you: 'You',
  poor: 'You do not have the money.',

  quest: { fresh: 'New quest', step: 'Next', done: 'Quest done', count: (n: number, m: number) => `${n} of ${m}`, coins: (n: number) => pence(n), xp: (n: number) => `${n} experience`, jobDone: 'Job done. The board pays.', morning: 'Morning. New notices on the board.' },
  journal: { tab: 'Journal', open: 'To do', board: 'From the board', closed: 'Done', none: 'Nothing to do. That will not last.', noneBoard: 'You have not read the board on the square today.', follow: 'Put on the list', drop: 'Take off the list', full: 'Five fit on the list. Take one off first.', listed: (n: number) => `Number ${n} on your list`, from: (n: string) => `From ${n}`, pay: 'Pays', item: 'Something to use' },
  notices: { title: 'The board', line: 'Three jobs a day. Paid by the notice. T. Crewe', take: 'Take the money', taken: 'Paid', left: (n: number, m: number) => `${n} of ${m}`, tomorrow: 'New notices tomorrow.', close: 'Close',
    kind: { harvester: ['Reapers', 'They are cutting what is already cut. Put some of them down.'], levy: ['Levies', 'Nobody called them up and nobody can send them home.'], birdscarer: ['Birdscarers', 'They throw at anything that moves. This week it was my hat.'], binder: ['Binders', 'They get the others up again.'], thresher: ['Wat', 'He has not stopped since May.'] } as Record<string, [string, string]>,
    chests: ['Lost property', 'Chests are standing about in Kingsacre. Open some before somebody else does.'], elite: ['The noise', 'It is Wat, at the Threshing Floor. People here would like to sleep.'], pack: (p: string) => [p, 'Clear it, please. The cart has to get through.'] as [string, string],
    what: (j: Job, place: (p: string) => string, kind: (k: string) => string) => (j.k === 'kind' ? `Put down ${j.n} ${kind(j.kind).toLowerCase()}` : j.k === 'chests' ? `Open ${j.n} chests` : j.k === 'elite' ? 'Put Wat down' : `Clear ${place(j.place)}`) },

  smith: { tab: "Harm's forge", title: 'The forge', scrap: 'Scrap', money: 'Pence', ways: { better: 'Work over', turn: 'Change a stat', apart: 'Take apart' }, pick: 'Pick something from your bag, or click what is worn.',
    better: { line: 'Every pass makes a piece and its stats a little better. Five passes and it is as good as it gets.', act: 'Work it over', most: 'It will not get any better than this.', step: (n: number, m: number) => `Pass ${n} of ${m}`, done: 'Better' },
    turn: { line: 'Pick one stat. Harm offers you two others for it, and you keep whichever you like. From then on only that one can change.', act: 'See what he can do', keep: 'Keep the old one', none: 'There is nothing on this to change.', only: 'Only this one can still change.', choose: 'Which one?' },
    apart: { line: 'You get scrap for it, and it is gone.', act: 'Take it apart', junk: (n: number, s: number) => (n ? `Take all junk apart (${n}) for ${s} scrap` : 'No junk to take apart'), locked: 'It is locked.', worn: 'Not while you are wearing it.', gives: (n: number) => `${n} scrap` }, cost: 'Costs', poor: 'Not enough', stars: (n: number) => `Worked over ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}` },
  trade: { tab: 'Gerrit Pole', line: 'New things every morning.' },
  dye: { tab: 'Nell Tabb', title: 'What shall it be?', done: (n: number) => `Wear it, ${pence(n)}`, line: 'Hair, beard and cloth. The rest she cannot help with.' },
  table: { title: 'What there is', line: 'One meal at a time. It lasts until the end of the day.', free: 'On the house', eaten: 'You are full of this already', soup: ['Pea soup', 'You can take more.'], beef: ['Cold beef', 'Your critical hits do more.'], tart: ['Plum tart', 'You find better things.'] } as { title: string; line: string; free: string; eaten: string } & Record<MealId, [string, string]>,
  bed: (n: number) => `A bed until morning, ${pence(n)}.`, slept: 'Up early. The fields are full again.',
  stash: { tab: 'Your box', title: 'Your box', line: 'All your characters share it.', full: 'The box is full', put: 'Put in', take: 'Take out', click: 'Right-click moves a thing across.' },
};
