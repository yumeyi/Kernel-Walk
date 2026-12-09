import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

const type = (label: string, v: string) => {
  const box = screen.getByRole('textbox', { name: label });
  act(() => {
    fireEvent.change(box, { target: { value: v } });
    fireEvent.blur(box);
  });
};

// the inputs sit in the Workbench side panel when it has an Inputs tab
const openInputs = () => {
  const tab = screen.queryByRole('tab', { name: 'Inputs' });
  if (tab)
    act(() => {
      fireEvent.click(tab);
    });
};

describe('io-performance formulas and chart', () => {
  it('substituted values keep enough digits to reproduce the result; a tiny load is not 0% (Fix4 L-io-systems-30)', () => {
    renderLesson(Lesson, { search: '?path=sendfile-sg' });
    openInputs();
    type(strings.en['in.rateMBs'], '10');
    type(strings.en['in.chunkKB'], '256');
    type(strings.en['in.coalesce'], '64');
    type(strings.en['in.switchUs'], '0.2');
    type(strings.en['in.memCopyGBs'], '40');
    type(strings.en['in.irqUs'], '0.5');
    const text = document.body.textContent ?? '';
    expect(text).toContain('= 39.0625 ops/s');
    expect(text).toContain('39.0625 / 64 = 0.610352 IRQ/s');
    expect(text).toContain('(2 × 39.0625) = 806,400 µs');
    // the load is tiny but not zero: never "0%" in the metric, the formula or the table
    expect(text).toContain('Total I/O CPU load (1 core)< 0.1%');
    expect(text).toContain('=< 0.01%');
    expect(text).toMatch(/sendfile\(\) \+ SG-DMA202< 0\.1%/);
  });

  it('a few interrupts a second keep decimals; rounded terms that miss the total use ≈ (Fix16 L-U19-03)', () => {
    renderLesson(Lesson, { search: '?path=sendfile-sg' });
    openInputs();
    type(strings.en['in.rateMBs'], '10');
    type(strings.en['in.chunkKB'], '256');
    type(strings.en['in.coalesce'], '64');
    type(strings.en['in.switchUs'], '0.2');
    type(strings.en['in.memCopyGBs'], '40');
    type(strings.en['in.irqUs'], '0.5');
    expect(document.body.textContent).toContain(`${strings.en['out.irqRate']}0.61 /s`);
    cleanup();
    renderLesson(Lesson, { search: '?path=mmap-write' });
    openInputs();
    type(strings.en['in.rateMBs'], '10');
    type(strings.en['in.chunkKB'], '1');
    type(strings.en['in.coalesce'], '16');
    type(strings.en['in.switchUs'], '0.2');
    type(strings.en['in.memCopyGBs'], '40');
    type(strings.en['in.irqUs'], '2');
    // 0.8% + 0.03% + 0.13% is 0.96%, the total 0.95%
    expect(document.body.textContent).toContain('0.8% + 0.03% + 0.13%≈0.95%');
  });

  it('the max-throughput metric says it is a CPU-only ceiling (S-io-systems-11)', () => {
    renderLesson(Lesson, { search: '?path=sendfile-sg' });
    expect(document.body.textContent).toContain(strings.en['out.maxThroughputHint']);
  });

  it('a load above the y-axis cap says it is off the scale (Fix4 L-io-systems-31)', () => {
    renderLesson(Lesson);
    openInputs();
    type(strings.en['in.rateMBs'], '4000');
    type(strings.en['in.chunkKB'], '1');
    type(strings.en['in.coalesce'], '1');
    type(strings.en['in.switchUs'], '5');
    type(strings.en['in.memCopyGBs'], '2');
    type(strings.en['in.irqUs'], '10');
    expect(document.body.textContent).toContain('above the scale');
  });
});
