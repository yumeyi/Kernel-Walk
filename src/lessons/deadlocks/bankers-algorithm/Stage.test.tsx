import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { simulate } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey, p: Record<string, string | number> = {}) =>
  strings.en[k].replace(/\{(\w+)\}/g, (_, x: string) => String(p[x]));
const REQ = strings.en['mx.requester'];

// S-deadlocks-12: the requester and the cells the pretend allocation changes were not marked
describe('banker stage during a request', () => {
  const trace = simulate(PRESETS.find((p) => p.id === 'grant')!.input);
  const at = trace.findIndex((s) => s.narration.key === 'req.pretend');
  const show = (i: number) =>
    render(
      <I18nProvider locale="en">
        <Stage state={trace[i]!.state} prev={trace[i - 1]!.state} t={t} />
      </I18nProvider>,
    ).container;
  const outlinedRows = (table: Element) =>
    [...table.querySelectorAll('td.delta')].map((td) =>
      td.parentElement!.querySelector('th')!.textContent!.slice(0, 2),
    );

  it('tags the requesting process and outlines the changed Allocation and Need cells', () => {
    const [alloc, max, need] = [...show(at).querySelectorAll('table')];
    for (const table of [alloc!, need!]) {
      const tagged = [...table.querySelectorAll('th[scope="row"]')].filter((th) =>
        th.textContent!.includes(REQ),
      );
      expect(tagged.map((th) => th.textContent)).toEqual([`P2${REQ}`]);
      // P2 asks for (0, 2, 1): two cells of its row change
      expect(outlinedRows(table)).toEqual(['P2', 'P2']);
    }
    expect(max!.textContent).not.toContain(REQ);
    expect(max!.querySelectorAll('td.delta')).toHaveLength(0);
  });

  it('outlines nothing in the matrices while the safety run only reads them', () => {
    const scan = trace.findIndex((s, i) => i > at + 1 && s.narration.key.startsWith('scan.'));
    expect(show(scan).querySelectorAll('td.delta')).toHaveLength(0);
  });
});

// Fix16 L-U12-04: the verdict step still said "Safe sequence so far: none yet".
describe('banker finish order at the verdict', () => {
  const last = (id: string) => {
    const trace = simulate(PRESETS.find((p) => p.id === id)!.input);
    return render(
      <I18nProvider locale="en">
        <Stage state={trace.at(-1)!.state} prev={trace.at(-2)!.state} t={t} />
      </I18nProvider>,
    ).container.textContent;
  };
  it('an unsafe state has no safe sequence', () => {
    const text = last('unsafe-state');
    expect(text).not.toContain('so far');
    expect(text).not.toContain('none yet');
    expect(text).toContain(strings.en['order.titleStuck']);
  });
  it('a safe state shows its safe sequence', () => {
    const text = last('safe');
    expect(text).toContain(strings.en['order.titleFinal']);
    expect(text).not.toContain('so far');
  });
});
