import content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import conventions_en from './conventions.en.mdx?raw';
import content_en from './content.en.mdx?raw';
import { strings } from './strings';
import { CODE } from './code';

describe('pipes lesson text', () => {
  it('Fix5: the non-blocking scenario is chosen so byte and page accounting agree', () => {
    expect(conventions_en).toContain('fails either way');
    expect(conventions_en).not.toContain('page multiples');
  });

  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('者自己身上），讀取者就會永遠阻塞（block）。執行「忘了');
    expect(content_zh).not.toContain('者自己身上），讀取者就會永遠阻塞（blocking）。執行「忘了');
  });
  it('Fix10 L-pipes-01: the default capacity is 16 pages, 64 KiB only with 4 KiB pages', () => {
    const all = [content_en, content_zh, JSON.stringify(strings), CODE.nonblock.code].join('\n');
    expect(all).not.toMatch(
      /64 KiB by default|預設 64 KiB|64 KiB, the Linux default|65536-byte buffer/,
    );
    expect(content_en).toContain(
      '16 pages by default on Linux since 2.6.11, which is 64 KiB with 4 KiB pages',
    );
    for (const k of ['basic.write', 'rule.2', 'init.nonblock', 'nonblock.pipe'] as const) {
      expect(strings.en[k]).toContain('16 pages');
      expect(strings['zh-TW'][k]).toContain('16 個');
    }
  });
  it('Fix10 L-pipes-02: inheritance is the usual way to share a pipe, not the only one', () => {
    expect(content_en).not.toContain('the only way for two processes to share it');
    expect(content_en).toContain('UNIX-domain socket');
    expect(content_zh).not.toContain('唯一方式就是**繼承**');
    expect(strings.en['init.fifo']).not.toContain('only processes that inherit it');
  });
  it('Fix10 L-pipes-03: the FIFO reader is the parent in the code, as the narration now says', () => {
    expect(strings.en['fifo.openR']).toContain('here the parent');
    expect(strings['zh-TW']['fifo.openR']).toContain('這裡是父行程');
  });

  it('Fix13 L-io-interface-01: F_SETFL keeps the other status flags (F_GETFL | O_NONBLOCK)', () => {
    expect(CODE.nonblock.code).toContain(
      'fcntl(fd[1], F_SETFL, fcntl(fd[1], F_GETFL) | O_NONBLOCK);',
    );
    expect(CODE.nonblock.code).not.toContain('F_SETFL, O_NONBLOCK');
    for (const loc of ['en', 'zh-TW'] as const) {
      expect(strings[loc]['nonblock.flag']).toContain('fcntl(fd[1], F_GETFL) | O_NONBLOCK');
      expect(strings[loc]['nonblock.flag']).not.toContain('F_SETFL, O_NONBLOCK');
    }
  });
});
