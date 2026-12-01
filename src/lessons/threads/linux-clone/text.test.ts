import { describe, expect, it } from 'vitest';
import { code } from './code';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { STRUCT_META } from './model';
import quiz from './quiz';

describe('linux-clone code', () => {
  it('Fix10 U03-2: the child of a raw clone() (no CLONE_SETTLS) uses write(), not stdio', () => {
    const child = code.code.slice(
      code.code.indexOf('static int child_fn'),
      code.code.indexOf('static int check_clone_flags'),
    );
    expect(child).toContain('write(STDOUT_FILENO');
    expect(child).not.toContain('printf(');
  });

  it('Fix11 L: a private TLS pointer still points at the parent’s TLS without CLONE_SETTLS', () => {
    expect(content_en).toContain('without that flag its TLS pointer still points at the parent’s');
    expect(content_zh).toContain('沒有這個旗標，它的 TLS 指標仍指向父任務那一塊');
    const note = STRUCT_META.private.note!;
    expect(note.en).toContain('CLONE_SETTLS');
    expect(note['zh-TW']).toContain('CLONE_SETTLS');
  });

  it('Fix13 M-threads-kernel-thread-01: gettid() returns a thread ID (TID), not a “kernel thread” ID', () => {
    expect(content_en).toContain('its own thread ID (TID), returned by `gettid()`');
    expect(content_zh).toContain('獨立的執行緒編號（TID，thread ID），由 `gettid()` 回傳');
    expect(content_en).not.toContain('kernel thread ID');
    expect(content_zh).not.toContain('核心執行緒（kernel thread）編號');
  });

  it('Fix14 L-linux-clone-01: model and quiz say TID, not kernel TID', () => {
    const all = JSON.stringify(STRUCT_META) + JSON.stringify(quiz);
    expect(all).not.toContain('kernel TID');
    expect(all).not.toContain('核心 TID');
  });
  it('Fix14 L-linux-clone-02: glibc 2.34+ pthread_create() uses clone3()', () => {
    const q = JSON.stringify(quiz);
    expect(q).toContain('glibc 2.34+ `pthread_create()` uses `clone3()` with the same flags');
    expect(q).toContain('glibc 2.34 起 `pthread_create()` 改用 `clone3()`，旗標相同');
    expect(q).not.toContain('both invoke `clone()`');
    expect(content_zh).toContain('glibc 2.34 起改用旗標相同的 `clone3()`');
    expect(content_en).toContain('`clone3()` with the same flags since glibc 2.34');
  });
});
