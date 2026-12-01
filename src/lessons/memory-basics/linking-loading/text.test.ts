import fix9_quiz from './quiz?raw';
import fix7_content_en_mdx from './content.en.mdx?raw';
import fix7_content_zh_TW_mdx from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import { strings } from './strings';
import meta from './meta';

describe('linking-loading lesson text', () => {
  it('Fix7: expand RELRO and ELF at their first use', () => {
    expect(fix7_content_en_mdx).toContain('RELRO being short for relocation read-only');
    expect(fix7_content_zh_TW_mdx).toContain('RELRO 是 relocation read-only 的縮寫');
    expect(fix7_content_en_mdx).toContain('**ELF** (<Term id="elf" />)');
    expect(fix7_content_zh_TW_mdx).toContain(
      '**<Term id="elf" />**（Executable and Linkable Format）',
    );
  });
  it('Fix10: GOT has one zh name and is spelled out once; a libc update applies at next start', () => {
    expect(fix7_content_zh_TW_mdx + fix9_quiz).not.toContain('全域偏移表');
    expect(fix7_content_zh_TW_mdx).toContain('GOT（global offset table，<Term id="got" />）');
    expect(fix9_quiz).toContain('GOT（global offset table，全域位移表）');
    expect(fix7_content_zh_TW_mdx).not.toContain('**GOT**（');
    expect(fix7_content_en_mdx).not.toContain('**GOT** slot (Global Offset Table)');
    const done = [strings.en['dyn.done'], strings['zh-TW']['dyn.done']];
    expect(done[0]).toContain('fixes every program the next time it starts');
    expect(done[0]).not.toContain('at once');
    expect(done[1]).toContain('下次啟動時');
  });
  it('Fix9: the shared-library explanation says the pages share frames, without 支撐', () => {
    expect(fix9_quiz).toContain('都放在同一批 frame（頁框）裡');
    expect(fix9_quiz).not.toContain('支撐');
  });
  it('Fix13 L-linking-loading-01: -z now is Ubuntu’s default, not only a hardening option', () => {
    expect(fix7_content_en_mdx).not.toContain('Hardened systems often turn it off');
    expect(fix7_content_en_mdx).toContain('Ubuntu’s compiler links with `-z now` by default');
    expect(fix7_content_en_mdx).toContain('link with `-Wl,-z,lazy`');
    expect(fix7_content_zh_TW_mdx).not.toContain('強化安全的系統常用 `-z now` 把它關掉');
    expect(fix7_content_zh_TW_mdx).toContain('Ubuntu 的編譯器預設以 `-z now` 連結');
    expect(fix7_content_zh_TW_mdx).toContain('要加 `-Wl,-z,lazy` 連結');
  });
  it('Fix13 L-linking-loading-02: Levine chapters cover libraries and shared libraries too', () => {
    expect(meta.references).toContain('Levine — Linkers and Loaders (2000), ch. 6, 7, 9 and 10');
  });
  it('Fix14 L-linking-loading-01: glibc static binaries can still load NSS libraries at run time', () => {
    expect(fix7_content_en_mdx).toContain(
      'through NSS (Name Service Switch), still load shared libraries at run time',
    );
    expect(fix7_content_zh_TW_mdx).toContain('執行時仍會載入共享函式庫');
  });
});
