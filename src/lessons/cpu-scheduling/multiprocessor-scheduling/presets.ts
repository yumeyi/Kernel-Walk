import type { Localized } from '@/i18n/locales';
import type { MpInput } from './engine';

export interface MpPreset {
  id: string;
  label: Localized;
  input: MpInput;
}

export const PRESETS: MpPreset[] = [
  {
    id: 'sqms-bounce',
    label: {
      en: 'Common queue cache bounce (3 tasks, q = 2)',
      'zh-TW': '共用佇列導致快取乒乓效應（3 個任務、q = 2）',
    },
    input: {
      mode: 'common',
      procs: [
        { id: 'P1', burst: 6, initialCore: 0, homeNode: 0 },
        { id: 'P2', burst: 6, initialCore: 1, homeNode: 1 },
        { id: 'P3', burst: 6, initialCore: 0, homeNode: 0 },
      ],
      quantum: 2,
      affinity: 'soft',
      balance: 'none',
      numaAware: true,
      hmpAware: true,
    },
  },
  {
    id: 'mqms-pull',
    label: {
      en: 'Per-core + soft affinity + pull balancing',
      'zh-TW': '每核佇列 + 軟親和性 + 拉取式平衡',
    },
    input: {
      mode: 'per-core',
      procs: [
        { id: 'P1', burst: 8, initialCore: 0, homeNode: 0 },
        { id: 'P2', burst: 8, initialCore: 0, homeNode: 0 },
        { id: 'P3', burst: 2, initialCore: 0, homeNode: 0 },
        { id: 'P4', burst: 2, initialCore: 1, homeNode: 1 },
      ],
      quantum: 4,
      affinity: 'soft',
      balance: 'pull',
      numaAware: true,
      hmpAware: true,
    },
  },
  {
    id: 'mqms-hard',
    label: {
      en: 'Hard affinity traps CPU 1 idle',
      'zh-TW': '硬親和性使 CPU 1 提早閒置',
    },
    input: {
      mode: 'per-core',
      procs: [
        { id: 'P1', burst: 8, initialCore: 0, homeNode: 0 },
        { id: 'P2', burst: 8, initialCore: 0, homeNode: 0 },
        { id: 'P3', burst: 2, initialCore: 0, homeNode: 0 },
        { id: 'P4', burst: 2, initialCore: 1, homeNode: 1 },
      ],
      quantum: 4,
      affinity: 'hard',
      balance: 'pull',
      numaAware: true,
      hmpAware: true,
    },
  },
  {
    id: 'numa-remote',
    label: {
      en: 'NUMA remote memory stalls vs local node',
      'zh-TW': 'NUMA 跨節點遠端存取延遲',
    },
    input: {
      mode: 'numa',
      procs: [
        { id: 'P1', burst: 4, initialCore: 1, homeNode: 0 },
        { id: 'P2', burst: 4, initialCore: 0, homeNode: 1 },
        { id: 'P3', burst: 4, initialCore: 1, homeNode: 0 },
        { id: 'P4', burst: 4, initialCore: 0, homeNode: 1 },
      ],
      quantum: 4,
      affinity: 'soft',
      balance: 'none',
      numaAware: false,
      hmpAware: true,
    },
  },
  {
    id: 'big-little',
    label: {
      en: 'Heterogeneous big.LITTLE placement',
      'zh-TW': '異質 big.LITTLE 核心配對',
    },
    input: {
      mode: 'hmp',
      procs: [
        { id: 'P1', burst: 10, initialCore: 1, homeNode: 0 },
        { id: 'P2', burst: 8, initialCore: 1, homeNode: 0 },
        { id: 'P3', burst: 4, initialCore: 0, homeNode: 1 },
        { id: 'P4', burst: 4, initialCore: 0, homeNode: 1 },
      ],
      quantum: 4,
      affinity: 'soft',
      balance: 'none',
      numaAware: true,
      hmpAware: true,
    },
  },
];
