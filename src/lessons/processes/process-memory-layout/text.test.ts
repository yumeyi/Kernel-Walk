import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import quiz from './quiz?raw';
import { strings } from './strings';

describe('process-memory-layout lesson text', () => {
  it('Fix5: quiz writes stack frame as one term', () => {
    expect(quiz).toContain('stack frame（堆疊框）');
    expect(quiz).not.toContain('stack（堆疊）框');
  });

  it('Fix6: the text introduces use after free before the quiz asks for it', () => {
    expect(quiz).toContain('use after free');
    expect(contentEn).toContain('*use after free*');
    expect(contentZh).toContain('*use after free*（釋放後使用）');
  });
  it('Fix10 L-gap-02: the kernel is mapped into the top of every address space', () => {
    expect(contentEn).toContain('the top of every address space holds the kernel');
    expect(contentEn).toContain('user/supervisor bit');
    expect(contentZh).toContain('每個位址空間的頂端放的是核心');
  });
  it('Fix10 L-gap-03: Lifetimes names use after free, double free and uninitialized reads', () => {
    for (const t of ['(use after free)', '(double free)', 'uninitialized read'])
      expect(contentEn).toContain(t);
    for (const t of ['（use after free）', '（double free）', '讀取未初始化的記憶體'])
      expect(contentZh).toContain(t);
  });
  it('Fix10 L-x3-04: links use the target lessons’ titles', () => {
    expect(contentZh).toContain('>漏洞緩解機制</LessonLink>');
    expect(contentEn).toContain('>The PCB and the Context Switch</LessonLink>');
  });

  it('Fix10: no page-table switch on a system call is the usual case; KPTI is the exception', () => {
    expect(contentEn).toContain('normally needs no page-table switch');
    expect(contentEn).toContain('kernel page-table isolation (KPTI)');
    expect(contentZh).toContain('系統呼叫通常不必切換 page table');
    expect(contentZh).toContain('（kernel page-table isolation，KPTI）');
  });

  it('Fix13 L-process-memory-layout-01 (U02): string literals sit in non-executable .rodata', () => {
    expect(contentEn).toContain('separate read-only, non-executable segment, `.rodata`');
    expect(contentZh).toContain('另一個唯讀、不可執行的區段 `.rodata`');
    expect(strings.en['region.text.note']).toBe('read-only · code executable');
    expect(strings['zh-TW']['region.text.note']).toBe('唯讀 · 程式碼可執行');
    expect(strings.en['step.load']).not.toContain('code and constants into text');
  });

  it('Fix13 L-process-memory-layout-01 (X3): threads also have their own registers and TLS', () => {
    expect(contentEn).not.toContain('they share everything else');
    expect(contentZh).not.toContain('其他東西都共用');
    expect(contentEn).toContain('own stack (and registers and thread-local storage)');
    expect(contentZh).toContain('自己的 stack（還有暫存器與執行緒區域儲存）');
  });

  it('Fix14 U02 doubt 1: the separate .rodata segment is the x86-64 GNU ld default', () => {
    expect(contentEn).toContain('in modern x86-64 Linux binaries in a separate read-only');
    expect(contentZh).toContain('現代 x86-64 Linux 執行檔把它們放在另一個唯讀');
  });
});
