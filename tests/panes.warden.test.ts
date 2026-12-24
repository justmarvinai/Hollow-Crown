import { expect, it } from 'vitest';
import { dull } from './panes';

it('every single Warden pane changes how a fight goes', () => { expect(dull('warden').join(' ')).toBe(''); }, 120000);
