import { expect, it } from 'vitest';
import { dull } from './panes';

it('every single Reaver pane changes how a fight goes', () => { expect(dull('reaver').join(' ')).toBe(''); }, 120000);
