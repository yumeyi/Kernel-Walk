import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { EDGES, NODES } from './model';
import quiz from './quiz';

describe('vm-case-studies lesson text', () => {
  it('Fix10: Windows’ working set is not Denning’s; dirty file pages usually go to flushers', () => {
    expect(content_en).toContain('This is not quite Denning’s working set');
    expect(content_zh).toContain('Denning 定義的工作集（最近 Δ 次參照用到的 page）不完全相同');
    const model = JSON.stringify(NODES);
    expect(model).toContain('not the pages used in the last Δ references');
    expect(model).not.toContain('working-set model of the thrashing lesson made concrete');
    expect(content_en).toContain('dirty file pages are usually left to the flusher threads');
    expect(content_zh).toContain('檔案的 dirty page 則通常留給 flusher');
    expect(model).toContain('a dirty file page is usually handed to the flusher threads');
    expect(model).toContain('檔案的 dirty page 則通常交給 flusher');
  });
  it('Fix5: state the order of the three watermarks', () => {
    expect(content_en).toContain('high > low > min');
  });
  it('Fix8: standby pages are repurposed directly, not demoted to the free list', () => {
    expect(content_en).not.toContain('oldest standby pages are repurposed as **free** pages');
    expect(content_en).toContain('Standby pages are not moved to the free list');
    expect(content_zh).toContain('standby page 不會被移到空閒串列');
    expect(JSON.stringify(NODES)).not.toContain('When a free page is needed');
  });
  it('Fix8: expand OOM', () => {
    expect(content_en).toContain('OOM (out-of-memory) killer');
    expect(content_zh).toContain('OOM killer（out-of-memory killer');
  });
  it('Fix9: the prose names the same Linux versions as the diagram note; no 支撐 for file-backed', () => {
    expect(content_en).toContain('Linux 5.9 and later (6.x/7.x)');
    expect(content_zh).toContain('Linux 5.9 及之後（6.x/7.x）');
    expect(content_zh + JSON.stringify(NODES)).not.toContain('支撐');
  });

  it('Fix11 Gap: reverse mapping for shared pages, and overcommit vs. commit limit', () => {
    expect(content_en).toContain('Linux keeps a **reverse map** (rmap)');
    expect(content_en).toContain(
      'one page-table entry (PTE); for a shared page that is a **prototype PTE**',
    );
    expect(content_en).toContain('Linux **overcommits** by default');
    expect(content_en).toContain('the **commit limit** (roughly RAM plus the page files)');
    expect(content_zh).toContain('**反向映射**（reverse map，rmap）');
    expect(content_zh).toContain('**prototype PTE**（原型 PTE）');
    expect(content_zh).toContain('Linux 預設會 **overcommit**（過度承諾）');
    expect(content_zh).toContain('**提交上限**（commit limit，大致是 RAM 加上 page file）');
  });
  it('Fix13 M-vm-case-studies-01: zswap keeps incompressible pages as-is since 6.18', () => {
    expect(content_en).toContain('sent straight to swap on disk by zswap up to 6.17');
    expect(content_en).toContain('since 6.18 zswap keeps it uncompressed in its pool');
    expect(content_en).toContain('with writeback disabled rejects it, leaving it in RAM');
    expect(content_zh).toContain(
      'zswap 在 6.17 以前直接送到磁碟上的交換空間（自 6.18 起以未壓縮形式留在池中',
    );
    expect(content_zh).toContain('關閉 writeback 時則拒收，page 留在 RAM');
    const model = JSON.stringify(NODES);
    expect(model).not.toContain('zswap sends them to swap on disk');
    expect(model).toContain('since 6.18 it keeps them uncompressed in its pool');
    expect(model).toContain('with writeback disabled it rejects them');
    expect(model).toContain('自 6.18 起以未壓縮形式留在池中');
    expect(model).not.toContain('Only incompressible pages and entries evicted');
    const c3 = EDGES.find((e) => e.id === 'c3')!;
    expect(c3.label.en).toBe('barely shrinks: sent to disk (zswap before 6.18)');
    expect(c3.label['zh-TW']).toBe('幾乎壓不小：送到磁碟（6.17 以前的 zswap）');
    const q = quiz.map((x) => x.explanation.en).join('\n');
    expect(q).not.toContain('such pages are sent to disk instead');
    expect(quiz.map((x) => x.explanation['zh-TW']).join('\n')).not.toContain(
      '這類 page 改送到磁碟',
    );
  });
  it('Fix13 L-vm-case-studies-02: Windows repurposes from the lowest-priority standby list first', () => {
    expect(content_en).toContain(
      'the oldest page of the lowest-priority standby list repurposed directly',
    );
    expect(content_zh).toContain('才直接挪用最低優先權 standby 串列中最舊的 page');
  });
  it('Fix14 L-vm-case-studies-01: zh names the zswap boundary one way (6.17 以前／自 6.18 起)', () => {
    const zh = content_zh + JSON.stringify(NODES) + JSON.stringify(EDGES) + JSON.stringify(quiz);
    expect(zh).not.toContain('6.18 以前');
    expect(zh).toContain('6.17 以前 zswap 壓不小的 page');
  });
});
