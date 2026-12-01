import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import meta from './meta';
import { code } from './code';
import quiz from './quiz';
import { strings } from './strings';

describe('boot-process lesson text', () => {
  it('Fix5: expand ESP', () => {
    expect(content_en).toContain('EFI System Partition (ESP)');
  });
  it('Fix8: the bootloader reads the kernel and initramfs as files, not raw sectors', () => {
    const body = code.code.slice(
      code.code.indexOf('void bootloader_main'),
      code.code.indexOf('void start_kernel'),
    );
    expect(body).toContain('read_file("/boot/vmlinuz")');
    expect(body).not.toContain('read_sectors');
  });
  it('Fix8: expand TPM', () => {
    const q = JSON.stringify(quiz);
    expect(q).toContain('TPM (Trusted Platform Module)');
    expect(q).toContain('TPM（Trusted Platform Module，信賴平台模組）');
  });
  it('Fix10 L-boot-process-01: Windows on UEFI runs bootmgfw.efi and winload.efi', () => {
    for (const c of [content_en, content_zh]) {
      expect(c).toContain('`bootmgfw.efi`');
      expect(c).toContain('`winload.efi`');
    }
  });
  it('Fix10 U01-1/U01-2/L-x3-04: UEFI spelled out, bootup(7) cited, link names its lesson', () => {
    expect(content_en).toContain('UEFI** (Unified Extensible Firmware Interface');
    expect(content_zh).toContain(
      'UEFI**（Unified Extensible Firmware Interface，統一可延伸韌體介面',
    );
    expect(meta.references.join(' ')).toContain('bootup(7)');
    expect(content_en).toContain('>Process Creation and Termination</LessonLink>');
    expect(content_zh).toContain('>行程建立與終止</LessonLink>');
  });

  it('Fix13 S-boot-process-01: cites the current UEFI specification, 2.11', () => {
    expect(meta.references.join(' ')).toContain('UEFI Specification 2.11');
  });

  it('Fix13 M-threads-kernel-thread-01: the kthreadd children are kernel-only kthreads', () => {
    expect(content_en).toContain(
      'kernel-only threads, kthreads such as kswapd, descend from `kthreadd`',
    );
    expect(content_zh).toContain(
      '只在核心中執行的核心執行緒，即 kthread，例如 kswapd，則來自 PID 2 的 `kthreadd`',
    );
  });

  it('Fix14 L-boot-process-01: PID 1 is the ancestor of almost every user-space process', () => {
    const en = strings.en['step.init'];
    const zh = strings['zh-TW']['step.init'];
    expect(content_en).toContain('the ancestor of almost every other user-space process');
    expect(content_en).toContain('helper programs the kernel starts itself, such as modprobe');
    expect(content_zh).toContain('幾乎是其他所有使用者空間行程的祖先');
    expect(content_zh).toContain('核心自己啟動的輔助程式，例如 modprobe');
    expect(en).not.toContain('every other user-space process descends from it');
    expect(en).toContain('almost every other user-space process');
    expect(zh).not.toContain('其他所有使用者空間行程都是它的後代');
    expect(zh).toContain('幾乎是其他所有使用者空間行程的祖先');
  });
});
