import { expect, it } from 'vitest';
import { compute } from './engine';

it('multiplies', () => expect(compute(3, 4).product).toBe(12));
