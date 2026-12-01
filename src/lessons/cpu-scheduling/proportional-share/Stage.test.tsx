import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { passNum, simulate } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey, p: Record<string, string | number> = {}) =>
  strings.en[k].replace(/\{(\w+)\}/g, (_, x: string) => String(p[x]));

describe('proportional-share pass display (S-cpu-scheduling-01)', () => {
  for (const mode of ['stride', 'fair-share'] as const) {
    it(`${mode}: the step's winner shows "before → after", the others one value`, () => {
      const preset = PRESETS.find((p) => p.input.mode === mode)!;
      const trace = simulate(preset.input);
      for (const step of trace) {
        const s = step.state;
        const { container, unmount } = render(
          <I18nProvider locale="en">
            <Stage state={s} onSeek={() => {}} t={t} />
          </I18nProvider>,
        );
        const befores = [...container.querySelectorAll('[data-testid="pass-before"]')].map(
          (e) => e.textContent,
        );
        const moved = s.procs.filter((p) => p.pass !== p.passBefore);
        const movedGroups =
          mode === 'fair-share' ? s.groups.filter((g) => g.pass !== g.passBefore) : [];
        expect(befores).toHaveLength(moved.length + movedGroups.length);
        if (s.winner !== null) {
          const w = s.procs[s.winner]!;
          expect(container.textContent).toContain(`${passNum(w.passBefore)} → ${passNum(w.pass)}`);
        } else {
          expect(befores).toHaveLength(0);
        }
        unmount();
      }
    });
  }
});
