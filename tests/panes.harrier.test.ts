import { expect, it } from 'vitest';
import { dull } from './panes';

it('every single Harrier pane changes how a fight goes', () => { expect(dull('harrier').join(' ')).toBe(''); }, 120000);
