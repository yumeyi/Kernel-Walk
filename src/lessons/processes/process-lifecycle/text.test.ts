import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';
import { CODE } from './code';
import { strings } from './strings';
import { simulate } from './engine';
import { translate } from '../../../i18n/locales';

describe('process-lifecycle lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('會**阻塞**（block）；');
    expect(content_zh).not.toContain('（blocking）');
  });

  it('Fix5: why the children call _exit() rather than exit()', () => {
    expect(content_en).toContain('call `_exit()` rather than `exit()`');
    expect(content_zh).toContain('呼叫的是 `_exit()` 而不是 `exit()`');
  });

  it('Fix7: conventions name scenarios as the selector does, not by id', () => {
    expect(conventions_en).not.toMatch(/`(zombie|orphan)`/);
    expect(conventions_zh).not.toContain('`orphan`');
    expect(conventions_zh).toContain('「孤兒行程」情境');
  });

  it('Fix13 M-process-lifecycle-01: the orphan child flushes stdio before _exit', () => {
    const lines = CODE.orphan.code.split('\n');
    const exit = lines.findIndex((l) => l.includes('_exit(0)'));
    expect(lines[exit - 1]).toContain('fflush(stdout);');
    expect(content_en).toContain('must `fflush(stdout)` before `_exit`');
    expect(content_zh).toContain('要在 `_exit` 之前先 `fflush(stdout)`');
  });

  it('Fix13 L-process-lifecycle-02/03: fork differs in more than its return value, and fails once', () => {
    expect(content_en).not.toContain('differ in only one way');
    expect(content_zh).not.toContain('只有一個地方不同');
    expect(content_en).toContain(
      'does not inherit pending signals, `fcntl` record locks or timers',
    );
    expect(content_zh).toContain('也不繼承待處理的訊號、`fcntl` 記錄鎖與計時器');
    expect(strings.en['facts.1']).toContain('On failure it returns −1 once, in the parent');
    expect(strings['zh-TW']['facts.1']).toContain('失敗時只在父行程回傳一次 −1');
  });

  it('Fix14 L-process-lifecycle-01: fork shares open files and memory mapped as shared, not only files', () => {
    expect(content_en).not.toContain('They share only open files');
    expect(content_en).toContain('explicitly mapped as shared before the fork');
    expect(content_zh).not.toContain('它們只共用開啟的檔案');
    expect(content_zh).toContain('在 fork 之前明確映射為共享的記憶體');
  });
  it('Fix14 L-process-lifecycle-02: an orphan may be adopted by a subreaper, not only PID 1', () => {
    expect(strings.en['facts.4']).toContain('init (PID 1) or the nearest subreaper');
    expect(strings['zh-TW']['facts.4']).toContain('init（PID 1）或最近的 subreaper');
    expect(CODE.orphan.code).toContain('a subreaper such as systemd --user in a desktop session');
    expect(CODE.orphan.code).not.toContain('init/systemd reaps it');
  });
  it('Fix14 L-process-lifecycle-03: with n = 0 the zh end narration does not claim children to reap', () => {
    const steps = simulate('loop', 0);
    const last = steps[steps.length - 1]!.narration;
    expect(last.params?.n).toBe(1);
    const zh = translate(strings['zh-TW'], last.key, last.params);
    expect(zh).toContain('它沒有子行程要回收');
    expect(zh).not.toContain('回收各自的子行程');
    const en = translate(strings.en, last.key, last.params);
    expect(en).toContain('It has no children to reap');
  });
});
