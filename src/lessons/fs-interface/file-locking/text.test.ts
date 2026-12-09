import quiz from './quiz';
import content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import meta from './meta';
import { strings } from './strings';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { code } from './code';

describe('file-locking lesson text', () => {
  it('Fix5: conventions describe conversions as the engine does', () => {
    expect(conventions_en).toContain('never wakes anyone');
    expect(conventions_en).not.toContain('ahead of the converter');
  });

  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('可以**阻塞**（block）到');
    expect(content_zh).not.toContain('可以**阻塞**（blocking）到');
  });
  it('Fix8: quiz names mail spoolers as programs, not the act of spooling', () => {
    const q = JSON.stringify(quiz);
    expect(q).toContain('郵件 spooler（把郵件排隊等候遞送的程式）');
    expect(q).not.toContain('郵件 spooling（spool）');
  });

  it('Fix10 L-file-locking-01: Linux mandatory locks blocked (EAGAIN with O_NONBLOCK); the demo refuses', () => {
    expect(content_en).toContain('blocks or refuses conflicting access');
    expect(content_en).toContain(
      'failed with `EAGAIN` under `O_NONBLOCK`; the demo always refuses',
    );
    expect(content_zh).toContain('會讓呼叫等待，設了 `O_NONBLOCK` 才以 `EAGAIN` 失敗');
    expect(strings.en['step.initMand']).toContain(
      'a conflicting call blocks (or fails with EAGAIN',
    );
    expect(strings['zh-TW']['step.initMand']).toContain('衝突的呼叫會被阻擋');
  });
  it('Fix10 L-file-locking-02: the mandatory-locking reference is fcntl_locking(2)', () => {
    const refs = JSON.stringify(meta);
    expect(refs).toContain('fcntl_locking(2) (“Mandatory locking”, removed in Linux 5.15)');
    expect(refs).not.toContain('fcntl(2) “Mandatory locking”');
  });

  it('Fix10 U10-1: the starvation note says a new shared request is checked against the holders only', () => {
    expect(content_en).toContain(
      'grants a new shared request whenever it is compatible with the current holders',
    );
    expect(content_en).not.toContain('grants whatever is compatible');
    expect(content_zh).toContain('新的共享請求只要和目前的持鎖者相容就會授予');
  });

  it('Fix13 S-file-locking-01: Linux fails a blocking fcntl() upgrade cycle with EDEADLK', () => {
    expect(content_en).toContain('fails at once with `EDEADLK`');
    expect(content_en).toContain('skips open-file-description locks');
    expect(content_zh).toContain('會立刻以 `EDEADLK` 失敗');
    expect(quiz[2]!.explanation.en).toContain('EDEADLK');
    expect(quiz[2]!.explanation['zh-TW']).toContain('EDEADLK');
  });

  it('Fix16 L-U20-02: the Mandatory tab says conversions still follow flock(), not fcntl()', () => {
    expect(strings.en['step.initMand']).toContain('converts locks as flock() does');
    expect(strings['zh-TW']['step.initMand']).toContain('鎖的轉換也照 flock() 先放掉舊鎖');
    expect(conventions_en).toContain('In both modes a conversion drops the old lock');
    expect(conventions_zh).toContain('兩種模式的鎖型態轉換都和 `flock()` 一樣');
    expect(code.code).toContain('Conversions still follow flock()');
  });
});
