import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import convZh from './conventions.zh-TW.mdx?raw';
import { code } from './code';
import { ADDR, BUF_SIZE, INPUTS, SCENARIOS, simulate, valueHex } from './engine';
import { strings } from './strings';

const final = (s: (typeof SCENARIOS)[number]) => simulate(s).at(-1)!.state;
const word = (s: ReturnType<typeof final>, id: string) => s.words.find((w) => w.id === id)!;

describe('buffer overflow walkthrough', () => {
  it('short input fits: nothing outside buf changes and main continues', () => {
    const s = final('normal');
    expect(s.outcome).toBe('ok');
    expect(s.words.filter((w) => w.corrupt).map((w) => w.id)).toEqual(['buf0', 'buf1']);
    expect(valueHex(word(s, 'ret').bytes)).toBe('0x0000000000401230');
    expect(s.pc).toBe('main');
  });

  it('32 filler bytes overwrite the saved frame pointer and the return address, and crash', () => {
    const s = final('crash');
    expect(valueHex(word(s, 'ret').bytes)).toBe('0x4141414141414141');
    expect(word(s, 'rbp').corrupt).toBe(true);
    expect(word(s, 'caller').corrupt).toBe(true); // the terminating zero overran by one byte
    expect(s.outcome).toBe('crash');
    expect(s.pc).toBe('fault');
  });

  it('the return address sits 24 bytes after the start of buf (16 + 8)', () => {
    expect(word(final('normal'), 'ret').off).toBe(BUF_SIZE + 8);
    // a 24-byte string is enough to start overwriting it with its terminating zero
    expect(INPUTS.hijack.length).toBe(27);
  });

  it('the crafted input redirects the return to unlock() using strcpy’s own terminator', () => {
    const s = final('hijack');
    expect(valueHex(word(s, 'ret').bytes)).toBe(valueHex([0x96, 0x11, 0x40, 0, 0, 0, 0, 0]));
    expect(ADDR.unlock).toBe(0x401196);
    expect(s.outcome).toBe('hijack');
    expect(s.pc).toBe('unlock');
    expect(word(s, 'caller').corrupt).toBe(false);
  });

  it('is deterministic and never mutates earlier steps', () => {
    const a = simulate('hijack');
    const b = simulate('hijack');
    expect(a).toEqual(b);
    expect(a[1]!.state.words[0]!.bytes.every((x) => x === 0xcc)).toBe(true);
    expect(a[1]!.state.words[3]!.corrupt).toBe(false);
  });

  for (const sc of SCENARIOS) {
    it(`${sc}: every step emits valid strings keys and code marks`, () => {
      const keys = new Set(Object.keys(strings.en));
      for (const step of simulate(sc)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], m).toBeDefined();
      }
    });
  }

  // Fix4 L-security-01 / L-security-02: narration that disagreed with the stage.
  it('the call step credits the prologue, not call, with the frame pointer and buf', () => {
    expect(strings.en['step.call']).toMatch(/greet’s prologue then pushes the saved frame pointer/);
    expect(strings['zh-TW']['step.call']).toMatch(/greet 的序言再推入/);
  });
  it('the caller-frame step writes the terminator; the overflow step counts the bytes', () => {
    const crash = simulate('crash');
    const callerStep = crash.find((s) => s.narration.key === 'step.copyCaller')!;
    expect(callerStep.narration.params?.n).toBe(1);
    expect(strings.en['step.copyCaller']).not.toMatch(/left to write/);
    expect(strings['zh-TW']['step.copyCaller']).not.toMatch(/要寫/);
    const over = simulate('hijack').find((s) => s.narration.key === 'step.copyOver')!;
    expect(over.narration.params?.over).toBe(12);
    for (const loc of ['en', 'zh-TW'] as const) {
      expect(strings[loc]['step.copyOver'].match(/\{over\}/g)).toHaveLength(2);
      expect(strings[loc]['step.copyOver']).not.toMatch(/Everything beyond|之外的一切/);
    }
  });
  // Fix4 M-security-01 (→L): the copy reaches four bytes of the return address, not three.
  it('the lesson text agrees that the hijack copy writes four return-address bytes', () => {
    expect(
      simulate('hijack').find((s) => s.narration.key === 'step.copyRet')!.narration.params?.n,
    ).toBe(4);
    expect(contentEn).not.toMatch(/only its three low bytes were written/);
    expect(contentZh).not.toMatch(/只寫了它最低的 3 個位元組/);
    expect(contentEn).toMatch(/reaches four of its bytes/);
  });
  // Fix4 L-security-04
  it('zh conventions has no stray dash before the semicolon', () => {
    expect(convZh).not.toMatch(/—；/);
  });
});

// Fix16 L-U25-05: the leave step says the caller's data is damaged only when that row was overwritten
describe('the epilogue sentence follows the caller row', () => {
  it('hijack keeps the caller row and says so; crash overwrites it', () => {
    for (const sc of SCENARIOS) {
      const leave = simulate(sc).find((s) => s.narration.key.startsWith('step.leave'))!;
      const caller = word(leave.state, 'caller');
      const rbp = word(leave.state, 'rbp');
      const want = !rbp.corrupt
        ? 'step.leave'
        : caller.corrupt
          ? 'step.leaveBad'
          : 'step.leaveBadRbp';
      expect(leave.narration.key, sc).toBe(want);
    }
    const hijack = simulate('hijack').find((s) => s.narration.key.startsWith('step.leave'))!;
    expect(hijack.narration.key).toBe('step.leaveBadRbp');
    const crash = simulate('crash').find((s) => s.narration.key.startsWith('step.leave'))!;
    expect(crash.narration.key).toBe('step.leaveBad');
  });
});
