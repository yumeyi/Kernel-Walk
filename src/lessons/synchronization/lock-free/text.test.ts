import content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import quiz from './quiz';

describe('lock-free lesson text', () => {
  it('Fix5: transactional memory gets its own paragraph', () => {
    expect(content_en).toContain('your own.\n\n**Transactional memory**');
  });

  it('Fix5: a version tag does not prevent use-after-free', () => {
    expect(content_en).toContain('still possible without safe reclamation');
    expect(content_zh).toContain('仍可能發生 use-after-free');
  });
  it('Fix9: RCU is expanded at its first use', () => {
    expect(content_en).toContain('read-copy-update');
    expect(content_zh).toContain('<Term id="rcu" first />');
  });

  it('Fix10 U05-2: Arm TME is a withdrawn specification, not a shipped feature', () => {
    expect(content_en).toContain(
      'Arm TME (Transactional Memory Extension), a specification Arm has withdrawn',
    );
    expect(content_zh).toContain('Arm TME（Transactional Memory Extension，已撤回的規格）');
    expect(content_zh).not.toContain('曾支援');
  });

  it('Fix11 M1: Intel TSX is gone from client CPUs but still on some Xeons', () => {
    expect(content_en).not.toContain('now retired');
    expect(content_en).toContain('some Xeon server processors still offer it');
    expect(content_zh).not.toContain('已停用）');
    expect(content_zh).toContain('部分 Xeon 伺服器處理器仍提供');
  });

  it('Fix13 L-lock-free-01: a tag in spare pointer bits can wrap quickly', () => {
    const q2 = quiz[1]!.explanation;
    expect(q2.en).not.toContain('The tag can wrap around only after an enormous number');
    expect(q2.en).toContain('a tag squeezed into a few spare pointer bits can wrap much sooner.');
    expect(q2['zh-TW']).not.toContain('標籤要經過非常大量的操作後才可能繞回來');
    expect(q2['zh-TW']).toContain('塞在指標少數空位元的標籤則可能很快繞回。');
  });

  it('Fix13 U05-2: load-linked/store-conditional is ABA-free only as a raw pair, not under C11 CAS', () => {
    expect(content_en).toContain(
      'immune to ABA when the whole update is written as one load-linked/store-conditional pair',
    );
    expect(content_en).toContain('a C11 `compare_exchange` built on it still compares values');
    expect(content_zh).toContain(
      '整個更新直接寫成一組 load-linked／store-conditional 時不受 ABA 影響',
    );
    expect(content_zh).toContain('以它實作的 C11 `compare_exchange` 仍是比較值');
  });

  it('Fix14 L-lock-free-01: a TM conflict is a write to the read/write set or a read of the write set', () => {
    expect(content_en).toContain(
      'writes a location the transaction has read or written, or reads one it has written',
    );
    expect(content_zh).toContain('寫入了交易讀過或寫過的位址，或讀取了交易寫過的位址');
    expect(content_zh).not.toContain('存取同一位址產生衝突');
    // only Intel TSX tracks in L1 (POWER8 uses an L2-attached TMCAM)
    expect(content_en).not.toContain('through L1 cache lines');
    expect(content_en).toContain('per cache line (Intel’s implementation in the L1 data cache)');
    expect(content_zh).toContain('以 cache line 為單位追蹤衝突（Intel 的實作在 L1 資料快取中）');
  });
});
