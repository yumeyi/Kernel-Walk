import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { simulate } from './engine';
import { PRESETS } from './presets';
import quiz from './quiz';
import { strings } from './strings';

describe('distributed-file-systems lesson text', () => {
  it('Fix5: CephFS keeps POSIX semantics; GFS and HDFS relax them', () => {
    expect(content_en).toContain('CephFS');
    expect(content_en).not.toContain('HDFS, Ceph — choose');
    expect(content_zh).toContain('CephFS');
    expect(content_zh).not.toContain('） 延續');
  });

  it('Fix10 L-distributed-file-systems-01: OpenAFS chunk sizes are the current defaults', () => {
    expect(content_en).not.toContain('64 KB');
    expect(content_zh).not.toContain('64 KB');
    expect(content_en).toContain('256 KB–1 MB for a disk cache, 8 KB for a memory cache');
    expect(content_zh).toContain('磁碟快取預設 256 KB 至 1 MB，記憶體快取 8 KB');
  });

  it('Fix10 L-distributed-file-systems-02: the quiz lists all 4 NFS messages of “Many reads”', () => {
    const actions = PRESETS.find((p) => p.id === 'reads')!.actions;
    expect(simulate('nfs', actions).at(-1)!.state.messages).toBe(4);
    expect(simulate('afs', actions).at(-1)!.state.messages).toBe(1);
    const q = quiz.find((x) => x.prompt.en.includes('Many reads'))!;
    expect(q.explanation.en).toContain('a check and a fetch at the first open');
    expect(q.explanation['zh-TW']).toContain('第一次開啟時確認並取得檔案');
  });

  it('Fix13 L-distributed-file-systems-01: NFSv2/v3 locking lives in the stateful Network Lock Manager', () => {
    expect(content_en).toContain('a separate protocol, the Network Lock Manager');
    expect(content_zh).toContain('本質上有狀態的檔案鎖被移到另一個協定：Network Lock Manager');
  });
  it('Fix13 U13 Q2: an AFS server crash loses callbacks; clients revalidate, the server does not rebuild', () => {
    expect(content_en).not.toContain('must rebuild callback state');
    expect(content_en).toContain('callbacks are lost; clients must revalidate their caches');
    expect(content_zh).not.toContain('必須重建 callback 狀態');
    expect(content_zh).toContain('callback 遺失；用戶端必須重新驗證快取');
  });
});

// Fix16 L-U27-V-02: only one client's callback is ever broken; the zh sentence names it, no 它們
describe('AFS callback break in zh', () => {
  it('names the client instead of 它們', () => {
    expect(strings['zh-TW']['step.afsCloseBreak']).not.toMatch(/它們/);
    expect(strings['zh-TW']['step.afsCloseBreak']).toContain('{who} 快取的副本');
  });
});
