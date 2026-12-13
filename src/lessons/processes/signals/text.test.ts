import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { strings } from './strings';

describe('signals lesson text', () => {
  it('Fix5: compare signal numbers across architectures, then macOS', () => {
    expect(content_en).toContain('18 on MIPS');
  });

  it('Fix6: SIGPIPE is synchronous, raised in the thread that called write()', () => {
    const asyncEn = content_en.slice(content_en.indexOf('**Asynchronous signals**'));
    const asyncZh = content_zh.slice(content_zh.indexOf('**非同步訊號**'));
    expect(asyncEn.slice(0, asyncEn.indexOf('## '))).not.toContain('SIGPIPE');
    expect(asyncZh.slice(0, asyncZh.indexOf('## '))).not.toContain('SIGPIPE');
    expect(content_en).toContain('raises `SIGPIPE` in the writing thread');
    expect(content_zh).toContain('寫入的那條執行緒會收到 `SIGPIPE`');
  });

  it('Fix7: the opening narration does not call a fault signal asynchronous', () => {
    expect(strings.en['init.default']).not.toContain('asynchronous notification');
    expect(strings.en['init.default']).toContain('synchronously by the kernel');
    expect(strings['zh-TW']['init.default']).not.toContain('非同步通知');
    expect(strings['zh-TW']['init.default']).toContain('由核心同步送出');
  });
  it('Fix10 L-x3-04: links use the target lessons’ titles', () => {
    expect(content_en).toContain('>Process Creation and Termination</LessonLink>');
    expect(content_zh).toContain('>行程建立與終止</LessonLink>');
    expect(content_en).toContain('>The PCB and the Context Switch</LessonLink>');
  });

  it('Fix13 L-signals-01: zh gives the same Ign example as en', () => {
    expect(content_zh).toContain('| **Ign** | 忽略 | `SIGCHLD` |');
    expect(content_zh).not.toContain('SIGURG');
  });

  it('Fix13 D3: SIGKILL stops almost any process, with the exceptions named', () => {
    expect(content_en).toContain('can stop almost any process (`init`, process ID 1, is protected');
    expect(content_zh).toContain('幾乎能停止任何行程（行程編號為 1 的 `init` 受到保護');
    for (const t of [content_en, strings.en['kill.fail']])
      expect(t).not.toMatch(/always stop any process|unconditional way/);
    expect(strings['zh-TW']['kill.fail']).not.toContain('無條件');
  });

  it('Fix14 L-signals-01: a killable sleep (TASK_KILLABLE) is woken by SIGKILL', () => {
    expect(content_en).not.toContain('acts on it only when it wakes)');
    expect(content_en).toContain('unless the kernel put it in a killable sleep');
    expect(content_zh).not.toContain('要等它醒來才會處理');
    expect(content_zh).toContain('除非核心讓它以 killable 方式睡眠，這時 SIGKILL 會立刻喚醒它');
  });
});
