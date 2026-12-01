import fix7_content_en_mdx from './content.en.mdx?raw';
import fix7_content_zh_TW_mdx from './content.zh-TW.mdx?raw';
import fix7_conventions_en_mdx from './conventions.en.mdx?raw';
import fix7_conventions_zh_TW_mdx from './conventions.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import quiz from './quiz';
import { codeFor } from './code';
import { simulate } from './engine';

describe('disk-scheduling lesson text', () => {
  it('Fix5: expand NCQ and TCQ', () => {
    expect(content_en).toContain('native command queuing');
  });

  it('Fix6: the comparison table has no empty cells', () => {
    for (const text of [content_en, content_zh]) {
      const rows = text.split('\n').filter((l) => /^\| \*\*(LOOK|C-LOOK)\*\*/.test(l));
      expect(rows).toHaveLength(2);
      for (const r of rows) expect(r).not.toMatch(/\|\s*\|/);
    }
    expect(content_en).toContain('(the lowest one when sweeping up)');
    expect(content_zh).toContain('（往上掃時是最低的那一個）');
  });

  it('Fix7: expand SSTF in the lesson and in the stand-alone conventions', () => {
    expect(fix7_content_en_mdx).toContain('**SSTF** (shortest seek time first)');
    expect(fix7_content_zh_TW_mdx).toContain('**SSTF**（shortest seek time first）');
    expect(fix7_conventions_en_mdx).toContain('**SSTF** (shortest seek time first)');
    expect(fix7_conventions_zh_TW_mdx).toContain('**SSTF**（shortest seek time first）');
  });

  it('Fix10 L-disk-scheduling-01: LOOK and C-LOOK do not visit every cylinder', () => {
    const q = quiz[2]!;
    expect(q.explanation.en).not.toContain('every cylinder');
    expect(q.explanation.en).toContain('within about one sweep cycle');
    expect(q.explanation['zh-TW']).not.toContain('每個磁柱');
    expect(q.explanation['zh-TW']).toContain('通常在一個掃描週期內');
  });

  it('Fix13 U09 question 4: almost two sweeps is the worst case, near an end of the disk', () => {
    expect(fix7_content_en_mdx).toContain('can wait up to almost two full sweeps');
    expect(fix7_content_en_mdx).toContain('can still wait up to almost two sweeps');
    expect(fix7_content_zh_TW_mdx).toContain('最多要等將近兩趟掃描');
    expect(fix7_content_zh_TW_mdx).toContain('最多仍要等將近兩趟掃描');
  });
  it('Fix14 M-disk-scheduling-01: the default scheduler follows the hardware queue count, not “no seek”', () => {
    const quizText = JSON.stringify(quiz);
    for (const t of [content_en, quizText])
      expect(t).not.toMatch(/because flash has no seek time|Linux therefore often uses the `none`/);
    expect(content_zh + quizText).not.toMatch(/預設通常是 \*\*none\*\*，因為|因此 Linux 對 NVMe/);
    expect(content_en).toContain(
      'The kernel picks the default by the number of hardware queues, not by the medium',
    );
    expect(content_en).toContain(
      'such as a hard disk or a SATA SSD (solid-state drive), gets mq-deadline',
    );
    expect(content_zh).toContain('核心依硬體佇列數、而不是依儲存媒體決定預設值');
    expect(quizText).toContain(
      'single-queue devices, including SATA (Serial Advanced Technology Attachment) SSDs, get mq-deadline',
    );
    expect(quizText).toContain(
      '單一佇列的裝置，包括 SATA（Serial Advanced Technology Attachment）介面的 SSD，則用 mq-deadline',
    );
  });

  it('Fix14 L-disk-scheduling-02: sweeping bounds the wait only if requests do not keep landing on the current cylinder', () => {
    expect(content_en).toContain(
      'as long as new requests do not keep arriving at the current cylinder',
    );
    expect(content_zh).toContain('只要新請求不是一直落在目前的磁柱上');
    const quizText = JSON.stringify(quiz);
    expect(quizText).not.toMatch(/within one full sweep cycle|一定會經過每個待處理的請求/);
  });

  it('Fix14 L-disk-scheduling-03: C-SCAN and C-LOOK return only when requests remain behind, in the code as in the engine', () => {
    for (const algorithm of ['cscan', 'clook'] as const) {
      const c = codeFor(algorithm);
      const guard =
        c.code.split('\n').findIndex((l) => l.includes('if (any_pending(queue, n))')) + 1;
      expect(guard, algorithm).toBeGreaterThan(0);
      expect(c.marks.jump![0]!, algorithm).toBeGreaterThan(guard);
      expect(c.marks.back![0]!, algorithm).toBeGreaterThan(guard);
      // nothing behind the head: no jump step, total is only the forward sweep
      const t = simulate({
        algorithm,
        cylinders: 200,
        head: 50,
        direction: 'up',
        requests: [60, 90],
      });
      expect(
        t.some((s) => s.marks?.includes('jump')),
        algorithm,
      ).toBe(false);
    }
  });
});
