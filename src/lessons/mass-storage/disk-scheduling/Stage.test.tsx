import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { simulate } from './engine';
import { DiskChart } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey) => strings.en[k];

describe('disk chart', () => {
  it('shows the waiting/served legend and never stacks two axis labels on each other', () => {
    const input = {
      cylinders: 1000,
      head: 0,
      requests: [500, 505, 510],
      algorithm: 'fcfs',
      direction: 'up',
    };
    const st = simulate(input as never)[0]!.state;
    const { container } = render(
      <DiskChart state={st} cylinders={1000} requests={[500, 505, 510]} t={t} />,
    );
    expect(container.textContent).toContain(strings.en['chart.pending']);
    expect(container.textContent).toContain(strings.en['chart.served']);
    const labels = [...container.querySelectorAll('text')].filter((e) =>
      ['500', '505', '510'].includes(e.textContent ?? ''),
    );
    for (const a of labels)
      for (const b of labels)
        if (a !== b && a.getAttribute('y') === b.getAttribute('y'))
          expect(
            Math.abs(Number(a.getAttribute('x')) - Number(b.getAttribute('x'))),
          ).toBeGreaterThanOrEqual(18);
  });
  // Fix16 L-U00-V-01: the legend's descenders (g, y) were clipped by the bottom of the SVG
  it('leaves room below the legend baseline for descenders', () => {
    const st = simulate({
      cylinders: 200,
      head: 53,
      requests: [98, 183],
      algorithm: 'fcfs',
      direction: 'up',
    } as never)[0]!.state;
    const { container } = render(
      <DiskChart state={st} cylinders={200} requests={[98, 183]} t={t} />,
    );
    const h = Number(container.querySelector('svg')!.getAttribute('viewBox')!.split(' ')[3]);
    const legend = [...container.querySelectorAll('text')].find(
      (e) => e.textContent === strings.en['chart.pending'],
    )!;
    const font = Number(legend.getAttribute('font-size'));
    expect(h - Number(legend.getAttribute('y'))).toBeGreaterThanOrEqual(0.3 * font);
  });
  it('step narration has no “1 cylinders”', () => {
    for (const v of Object.values(strings.en)) expect(v).not.toMatch(/\{d\} cylinders/);
  });
});
