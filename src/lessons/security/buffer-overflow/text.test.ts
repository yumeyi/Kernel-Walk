import codeSource from './code?raw';
import fix7_conventions_en_mdx from './conventions.en.mdx?raw';
import fix7_conventions_zh_TW_mdx from './conventions.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';

describe('buffer-overflow lesson text', () => {
  it('Fix5: little-endian explains why the low bytes come first', () => {
    expect(content_en).toContain('little-endian');
  });

  it('Fix7: the stand-alone conventions expand PIE and ASLR', () => {
    expect(fix7_conventions_en_mdx).toContain(
      'position-independent executable (PIE), one built with `-no-pie`',
    );
    expect(fix7_conventions_en_mdx.split('(position-independent executable)').length).toBe(1); // Fix10: once
    expect(fix7_conventions_en_mdx).toContain('address space layout randomization (ASLR)');
    expect(fix7_conventions_zh_TW_mdx).toContain('position-independent executable，PIE');
    expect(fix7_conventions_zh_TW_mdx).not.toContain('stack frame（堆疊框））');
  });

  it('Fix13 U12 Q3: the compile comment uses -no-pie, which the fixed 0x401196 needs', () => {
    expect(codeSource).toContain('-fno-stack-protector -no-pie -o vuln vuln.c');
  });
});
