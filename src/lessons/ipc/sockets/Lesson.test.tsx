import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepTo } from '../../_testRender';
import { simulate } from './engine';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

describe('sockets blocked badge', () => {
  it('names the call the server is actually blocked in', () => {
    for (const [sc, key, text, other] of [
      ['tcp', 'tcp.sAccept', 'BLOCKED in accept()', 'recvfrom'],
      ['udp', 'udp.sRecv', 'BLOCKED in recvfrom()', 'accept'],
    ] as const) {
      const { container } = renderLesson(Lesson, { search: `?scenario=${sc}` });
      const k = simulate(sc).findIndex((s) => s.narration.key === key);
      stepTo(container, k);
      expect(container.textContent, sc).toContain(text);
      expect(container.textContent, sc).not.toContain(`BLOCKED in ${other}`);
      cleanup();
    }
  });
});

describe('sockets wire arrows', () => {
  it('stacked (mobile) layout points the arrows down/up, wide layout right/left', () => {
    const { container } = renderLesson(Lesson, { search: '?scenario=tcp' });
    stepTo(
      container,
      simulate('tcp').findIndex((s) => s.narration.key === 'tcp.handshake'),
    );
    const narrow = [...container.querySelectorAll('.sm\\:hidden')].map((e) => e.textContent);
    const wide = [...container.querySelectorAll('.sm\\:inline')].map((e) => e.textContent);
    expect(narrow).toEqual(['↑', '↓']);
    expect(wide).toEqual(['←', '→']);
  });
});

describe('Fix8: sockets call table', () => {
  it('localizes the blocks / returns notes in zh-TW', () => {
    const { container, getByRole } = renderLesson(Lesson, {
      locale: 'zh-TW',
      search: '?scenario=tcp',
    });
    fireEvent.click(getByRole('tab', { name: strings['zh-TW']['panel.table'] }));
    const cells = [...container.querySelectorAll('tbody td')].map((td) => td.textContent);
    expect(cells).toContain('accept()（阻塞）');
    expect(cells).toContain('connect() 返回');
    expect(cells.join()).not.toMatch(/blocks|returns/);
  });
});
