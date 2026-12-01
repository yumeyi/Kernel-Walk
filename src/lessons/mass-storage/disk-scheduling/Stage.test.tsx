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
  it('step narration has no “1 cylinders”', () => {
    for (const v of Object.values(strings.en)) expect(v).not.toMatch(/\{d\} cylinders/);
  });
});
