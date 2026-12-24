import { expect, it } from 'vitest';
import { dull } from './panes';

it('every single Cantor pane changes how a fight goes', () => { expect(dull('cantor').join(' ')).toBe(''); }, 120000);
