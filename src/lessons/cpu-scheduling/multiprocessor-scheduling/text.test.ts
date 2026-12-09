import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import convEn from './conventions.en.mdx?raw';
import convZh from './conventions.zh-TW.mdx?raw';
import { codeFor } from './code';
import { strings } from './strings';

describe('multiprocessor-scheduling lesson text', () => {
  it('Fix13 L-multiprocessor-scheduling-01: Windows 8.1+ shares ready queues between processors', () => {
    expect(contentEn).not.toContain('Windows uses per-processor ready queues with');
    expect(contentEn).toContain(
      'Windows (since 8.1) combines per-processor ready queues for affinitized threads with ready queues shared by small groups of processors',
    );
    expect(contentZh).not.toContain('Windows 為每顆邏輯核心維護就緒佇列');
    expect(contentZh).toContain(
      'Windows（8.1 起）對綁定處理器的執行緒使用每顆處理器各自的就緒佇列',
    );
    expect(contentZh).toContain('數顆處理器共用的就緒佇列');
    expect(contentZh).toContain('親和遮罩');
  });

  it('Fix16 L-U07-05, L-U07-06: the pull rule leaves an idle owner its head in code and conventions; NUMA starts, not pins', () => {
    expect(codeFor('per-core').code).toContain(
      'queue_len(&ready_q[1 - cpu]) > (cpu_idle(1 - cpu) ? 1 : 0)',
    );
    expect(convEn).toContain('unless that core is also idle and has only one waiting process');
    expect(convZh).toContain('只有一個等待中的行程，就留給它自己啟動');
    expect(strings.en['in.numaAware']).toBe('NUMA-aware placement (start on the home node)');
    expect(strings['zh-TW']['in.numaAware']).toBe('NUMA 感知配置（從家節點開始執行）');
  });
});
