import type { Lesson } from '../morning';
/** What is said on the way to Kingsacre, before anybody has touched a key (app/road.ts) */
export const ROAD_TEXT = {
  hob: 'Hob Tanner', dunstan: 'Dunstan',
  toll0: "Eight men on that tollgate, and not one of them wanted the toll.", toll1: 'And they let the pole down behind us.',
  pay0: 'Eleven shillings, that one gets.', pay1: 'I could have had a dog for two.',
  will0: "That's Will Harker. He's out early.", will1: "I'll just say good morning.", will2: 'Morning, Will.',
  whoa: 'Dora! Whoa! Whoa!', up0: 'Up. Get up!', up1: 'How can anybody sleep through that?',
  place: 'Kingsacre', hour: 'The road to Harrow Cross, two hours after sunrise', skip: 'Skip',
};
export type RoadLine = Exclude<keyof typeof ROAD_TEXT, 'hob' | 'dunstan' | 'place' | 'hour' | 'skip'>;
/** which key, and what it does. An ability is called by its name */
export const LESSON_TEXT: Record<Lesson, string> = {
  move: 'Walk', strike: 'Hit. Keep clicking and the next blow follows', heavy: 'Heavy blow. It knocks them off balance', dash: 'Dodge. Nothing touches you while you do', skill: 'needs a moment before you can use it again', flask: 'Drink', take: 'Pick it up', bag: 'Open your bag and look at it',
};
/** what is said while they come for the cart. n = the group, counted from 0 */
export const MORNING_TEXT = {
  wave: ['Will? Will, it\'s Hob. Put that down.', 'Three more, out of the corn!', ''],
  won: ['He mended my gate in spring.', '', ''],
  leaves: "Dunstan's still back there. Stay with the cart!", again: 'Get up! They\'re not finished.', edge: 'I was paid to stay with the cart.', over: 'Somebody in Harrow Cross owes me five and six.',
};
