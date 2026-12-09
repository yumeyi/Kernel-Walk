import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { translate } from '@/i18n/locales';
import { CODE } from './code';
import { simulate, type ScenarioId } from './engine';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey, p?: Record<string, string | number>) => translate(strings.en, k, p);

function texts(sc: ScenarioId) {
  return simulate(sc).map((st) => {
    const { container, unmount } = render(
      <I18nProvider locale="en">
        <Stage state={st.state} t={t} />
      </I18nProvider>,
    );
    const side = (name: string) =>
      container.querySelector(`section[aria-label="${name}"]`)?.textContent ?? '';
    const out = { key: st.narration.key, client: side('Client'), server: side('Server') };
    unmount();
    return out;
  });
}

describe('sockets Fix16', () => {
  it('L-U04-07: the backlog setup step lights bind() as well as socket() and listen()', () => {
    const setup = simulate('backlog').find((s) => s.narration.key === 'backlog.setup')!;
    expect(setup.marks).toEqual(['socket', 'bind', 'listen']);
    const line = CODE.backlog.code.split('\n')[CODE.backlog.marks.bind![0]! - 1]!;
    expect(line).toContain('bind(ls');
  });

  it('L-U04-08: the UDP client lists the inherited bound socket 3 and its own socket 4', () => {
    const steps = texts('udp');
    const from = steps.findIndex((s) => s.key === 'udp.cSocket');
    for (const s of steps.slice(from)) {
      expect(s.client, s.key).toContain('socket 3: bound to port (inherited from the parent)');
      expect(s.client, s.key).toContain('socket 4: socket created');
    }
  });

  it('S-U04-10: a side waiting for data is shown blocked in read() / recvfrom()', () => {
    const tcp = texts('tcp');
    const at = (k: string) => tcp.find((s) => s.key === k)!;
    expect(at('tcp.cWrite').server).toContain('BLOCKED in read()');
    expect(at('tcp.sRead').client).toContain('BLOCKED in read()');
    expect(at('tcp.sWrite').client).toContain('BLOCKED in read()');
    expect(at('tcp.cRead').client).not.toContain('BLOCKED');
    expect(at('tcp.cRead').server).toContain('BLOCKED in read()');
    expect(at('tcp.cClose').server).toContain('BLOCKED in read()');
    expect(at('tcp.sEof').server).not.toContain('BLOCKED');
    const udp = texts('udp');
    const u = (k: string) => udp.find((s) => s.key === k)!;
    expect(u('udp.sGot').client).toContain('BLOCKED in recvfrom()');
    expect(u('udp.sReply').client).toContain('BLOCKED in recvfrom()');
    expect(u('udp.cGot').client).not.toContain('BLOCKED');
  });
});
