/** What is written, said and shown when you touch something out in the open. Rules in docs/WRITING.md */
import type { Grace, NookKind } from '../wild';

/** what the button says */
export const NOOK_TEXT: Record<NookKind, string> = { cock: 'Search the hay', boughs: 'Shake the tree', font: 'Fill your flask', post: 'Light the candle', toll: 'Ring for supper', penny: 'Throw in a penny', camp: 'Cook something', pet: 'Say hello', doll: 'Pick up the straw doll', page: 'Read it', dig: 'Dig here', bramble: 'Cut the brambles', boulder: 'Break the boulder', log: 'Chop through the trunk', sunk: 'Fish for the chest' };
export const WILD_TEXT = {
  nothing: 'Hay.', hen: 'It was only a hen.', sleeper: 'There was somebody in it.', apples: 'Apples', wish: 'You find a little more until tonight.', poor: 'You do not have a penny.', font: 'One flask filled', candle: { move: 'You walk faster for a while.', cool: 'Your abilities come back faster for a while.', crit: 'You hit harder now and then for a while.', flask: 'Your flask does more for a while.', find: 'You find better things for a while.' } as Record<Grace, string>, five: 'All five are lit. Somebody left you something.',
  toll: 'They heard that.', wave: (n: number, of: number) => `${n} of ${of}`, tolled: 'Supper is over.', goose: 'That goose has a purse round its neck.', gooseGot: 'The goose is fine.', gooseAway: 'It got away. It looked pleased.',
  doll: (n: number, of: number) => `${n} of ${of} straw dolls`, dolls: 'That was the last of them.', drawing: 'A drawing of a place', drawn: 'Look at it in your journal', hidden: 'You found a hiding place', open: 'The way is clear',
  secrets: { title: 'Found in Kingsacre', doll: 'Straw dolls', page: 'Papers', draw: 'Drawings followed', hide: 'Hiding places', line: 'What is still out there does not show on the map.', none: 'Nothing yet.' }, papers: { tab: 'Papers', title: 'Papers', drawings: 'Drawings', drawingLine: 'Somebody drew the place where they buried something. Find it and dig.', dug: 'Dug up', none: 'You have not picked up any papers yet.', close: 'Put it away' }, pets: { dog: 'Bailiff', cat: 'Quarter Day' }, petted: { dog: 'His name is Bailiff. He belongs to nobody and has eaten twice today.', cat: 'Her name is Quarter Day. She turns up when there is money about.' },
};
/** eight papers lying about in Kingsacre: what it is, who wrote it, what it says */
export const PAGES_TEXT: Record<string, { title: string; text: string[]; by?: string }> = {
  page1: { title: 'A list, folded twice', text: ['Oil for the hinge.', 'Twine, two balls.', 'Ask Reeve about Tuesday.', 'Ask Reeve about Wednesday.', 'Do not ask Reeve.'] },
  page2: { title: 'Pinned to a fence', text: ['Whoever is moving my fence at night: I have counted my steps, and I am now on your side of it.', 'I liked it better where it was.'], by: 'H. Dorn' },
  page3: { title: 'A page from a school book', text: ['The cow is a useful animal.', 'The cow is a useful animal.', 'The cow is a useful animal.', 'The teacher has gone out to the barley. We have been told to keep writing.'] },
  page4: { title: 'A letter that was never sent', text: ['Dear Anna,', 'The bed is hard and the soup is good. The nurse says I may go home on Friday. There is nothing wrong with you either, so come and visit, and bring the cards.', 'Everybody here is sleeping very well.'], by: 'Tobias' },
  page5: { title: 'Orders for the levy', text: ['Stand at the gate. Let nobody through without a paper.', 'If anybody asks what the paper is for, that is on the next page.'], by: 'By order of the Reeve of Kingsacre' },
  page6: { title: 'The back of a bill', text: ['Two shillings I owe Wat.', 'One shilling Wat owes me.', 'He says that makes three.'] },
  page7: { title: 'Scratched on a roof tile', text: ['Perch, 38 cm. Witness: my wife.', 'Perch, 51 cm. No witness.', 'The Miller, about a yard. He looked at me.'], by: 'A. Rook, off the jetty' },
  page8: { title: 'In a bottle, corked', text: ['If you are reading this you have come through my brambles. I grew them for eleven years.', 'There is silver in the rocks here. Take some, but do not tell my brother.'] },
};
