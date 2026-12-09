import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { parseBuddyOps, simulateBuddy } from './buddy';
import { BuddyStage } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey, p?: Record<string, string | number>) =>
  strings.en[k].replace(/\{(\w+)\}/g, (_, n) => String(p?.[n] ?? ''));

// Fix16 L-U16-07: 4 KB and 8 KB blocks had no text, only a colour and a hover title
describe('buddy map names small blocks', () => {
  it('lists every block in use in words, small ones included', () => {
    const st = simulateBuddy({ ops: parseBuddyOps('alloc A 4, alloc B 4, alloc C 8') }).at(
      -1,
    )!.state;
    const { container } = render(
      <I18nProvider locale="en">
        <BuddyStage state={st} t={t} ids={['A', 'B', 'C']} />
      </I18nProvider>,
    );
    expect(container.textContent).toContain('In use: A (4 KB at 0 KB), B (4 KB at 4 KB), C (8 KB');
  });
});
