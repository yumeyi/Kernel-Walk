import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { PRESETS } from './presets';
import { EDGES, NODES } from './model';
import quiz from './quiz';

describe('storage-management lesson text', () => {
  it('Fix7: Try this quotes the questions exactly as the Questions tab shows them', () => {
    for (const i of [0, 1]) {
      expect(content_en).toContain(`“${PRESETS[i]!.question.en}”`);
      expect(content_zh).toContain(`「${PRESETS[i]!.question['zh-TW']}」`);
    }
  });
  it('Fix8: the two-formats question opens a box that names both kinds and who does each', () => {
    const tour = PRESETS.find((p) => p.id === 'two-formats')!;
    const box = JSON.stringify(NODES.find((n) => n.id === tour.select));
    expect(box).toContain('Done by the manufacturer');
    expect(box).toContain('logical formatting, is done later by the operating system');
    expect(box).toContain('邏輯格式化，之後由作業系統完成');
  });
  it('Fix8: expand MBR and GPT', () => {
    expect(content_en).toContain('**MBR** (master boot record:');
    expect(content_en).toContain(
      '**GPT** (GUID partition table), a table that names partitions by GUIDs (globally unique identifiers)',
    );
    expect(content_zh).toContain('**MBR**（master boot record，主開機紀錄：');
    expect(content_zh).toContain(
      '**GPT**（GUID partition table），也就是以 GUID（globally unique identifier，全域唯一識別碼）標示分割區的分割表',
    );
  });
  it('Fix9: SMART is expanded at its first use', () => {
    expect(content_en).toContain('SMART (Self-Monitoring, Analysis and Reporting Technology)');
    expect(content_zh).toContain('SMART（Self-Monitoring, Analysis and Reporting Technology，');
  });

  it('Fix10 L-x3-01: the MBR node gives today’s 440 + 4 + 2 layout of the 446-byte area', () => {
    const text = JSON.stringify(NODES);
    expect(text).toContain('440 bytes of code, a 4-byte disk signature and 2 reserved bytes');
    expect(text).toContain('440 位元組程式碼、4 位元組的磁碟簽章與 2 個保留位元組');
    expect(440 + 4 + 2).toBe(446);
  });

  it('Fix13 D7 (U09 question 2): UEFI follows the NVRAM entry; the ESP type GUID is the fallback', () => {
    const model = JSON.stringify(NODES);
    expect(model).not.toContain('relies on UEFI finding the right partition by its type GUID');
    expect(model).toContain(
      'UEFI follows an NVRAM boot entry that names the partition (by its unique GUID)',
    );
    expect(model).toContain('with no entry it looks for the ESP by its type GUID');
    expect(model).toContain('沒有開機項目時，才依類型 GUID 找 ESP');
    const b3 = EDGES.find((e) => e.id === 'b3')!;
    expect(b3.label.en).toContain('names the partition by its unique GUID');
    expect(b3.label['zh-TW']).toContain('以唯一 GUID 指名分割區');
    const en = quiz.map((q) => q.explanation.en).join('\n');
    const zh = quiz.map((q) => q.explanation['zh-TW']).join('\n');
    expect(en).not.toContain(
      'finds the EFI (Extensible Firmware Interface) system partition (ESP) by its type GUID',
    );
    expect(en).toContain('With no boot entry, it looks for the ESP by its type GUID');
    expect(zh).not.toContain('依類型 GUID 找到 EFI');
    expect(zh).toContain('沒有開機項目時，才依類型 GUID 找 ESP');
  });
  it('Fix14 L-storage-management-01: the host can ask the drive to re-format (Format NVM, FORMAT UNIT)', () => {
    const model = JSON.stringify(NODES);
    expect(content_en).not.toContain('you cannot redo it on a modern drive');
    expect(content_zh).not.toContain('在現代硬碟上你無法重做');
    expect(content_en).toContain(
      '`Format NVM` or SCSI (Small Computer System Interface) `FORMAT UNIT` command, which can change the sector size',
    );
    expect(content_zh).toContain('主機無法自己重新劃分磁軌，最多只能請磁碟機自己重新格式化');
    expect(model).not.toMatch(/they only overwrite it|並不會真的重做這件事/);
    expect(model).toContain('the most a host can do is ask the drive to re-format itself');
    expect(model).toContain('主機最多只能請磁碟機自己重新格式化');
  });
});
