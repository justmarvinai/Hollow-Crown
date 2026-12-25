/** What happens by itself out there, and what the ones with a name are called. Rules in docs/WRITING.md */
import type { Habit } from '../moves';

/** everybody who is worth a name on the screen. [name, who they were] */
export const WHO: Record<string, [string, string]> = {
  thresher: ['Wat', 'The Thresher'], beadle: ['Corvin Ott', 'The Beadle'], miller: ['Joost Pask', 'The Miller'], queen: ['The Old Queen', 'She was here before the chapel'],
  nan: ['Quick Nan', 'Always first at the end of the row'], ebbe: ['Ebbe Post', 'Has never been moved'], tilde: ['Tilde Imme', 'Kept bees'], corporal: ['The Corporal', 'Had seven men and wants them back'],
  piet: ['Long Piet', 'Carried two at a time'], griet: ['Griet Imme', "Tilde's sister"], sergeant: ['The Sergeant', 'Nobody told him to stop'], magpie: ['The Magpie', 'There is something shiny in the straw'],
};
export const WHO_DOWN: Record<string, string> = { thresher: 'Wat is down', beadle: 'The Beadle is down', miller: 'The Miller is down', queen: 'The Old Queen is down' };
export const HABIT_TEXT: Record<Habit, string> = { quick: 'Quick', stubborn: 'Stubborn', bees: 'With bees', loud: 'Loud' };
export const HAPPEN_TEXT = {
  wagon: { go: ['The tithe wagon is on the road', 'It is going up to the barn. Stop it before it gets there.'], north: ['The tithe wagon is on the road', 'It is going through to the Reeve. Stop it before Acre Gate.'], won: ['Nobody is pulling it any more', 'Take what you can use.'], in: ['The wagon got through', 'There is another one tomorrow.'] } as Record<'go' | 'north' | 'won' | 'in', [string, string]>, load: 'Unload the wagon', mark: 'The tithe wagon',
  runner: { near: 'Somebody is hiding here', gone: (n: string) => [`${n} got away`, 'You will find them in Harrow Cross.'] as [string, string] },
  down: (n: string) => `${n} is down`,
};
