import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { translate } from '@/i18n/locales';
import { simulate } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const trace = simulate(PRESETS.find((p) => p.id === 'eevdf-eligible')!.input);
const show = (i: number, locale: 'en' | 'zh-TW' = 'en') =>
  render(
    <I18nProvider locale={locale}>
      <Stage
        state={trace[i]!.state}
        onSeek={() => {}}
        t={(k: StringKey, p) => translate(strings[locale], k, p)}
      />
    </I18nProvider>,
  ).container.textContent ?? '';

describe('linux-cfs stage (Fix16 M-U06-01)', () => {
  it('a mid-slice tick is not shown as a pick', () => {
    const i = trace.findIndex((s) => s.state.kept);
    expect(i).toBeGreaterThan(0);
    const en = show(i);
    expect(en).not.toContain('picked');
    expect(en).toContain('mid-slice');
    expect(en).toContain('no pick:');
    expect(en).not.toContain('EEVDF picks earliest-vd eligible');
    expect(show(i, 'zh-TW')).toContain('續用配額中');
  });

  it('a tick that picks still says picked', () => {
    const i = trace.findIndex((s) => s.state.running !== null && !s.state.kept);
    expect(show(i)).toContain('picked');
  });
});
