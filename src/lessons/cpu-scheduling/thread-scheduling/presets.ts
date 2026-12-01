import type { Localized } from '@/i18n/locales';
import type { RegionId, ScopeMode } from './model';

export interface ScopePreset {
  id: string;
  question: Localized;
  mode: ScopeMode;
  select: RegionId;
  lwpCount?: 1 | 2;
  highlightMark?: string;
}

export const PRESETS: ScopePreset[] = [
  {
    id: 'pcs-mm',
    question: {
      en: 'In M:M threads, where do T1–T3 compete with each other?',
      'zh-TW': '在 M:M 多執行緒模型下，T1–T3 在哪裡彼此競爭？',
    },
    mode: 'pcs',
    select: 'pcs-sched',
    lwpCount: 2,
  },
  {
    id: 'scs-1to1',
    question: {
      en: 'In 1:1 (Linux/Windows/macOS), how does T1 compete against Process B’s T4?',
      'zh-TW': '在 1:1（Linux/Windows/macOS）下，T1 如何與行程 B 的 T4 競爭？',
    },
    mode: 'scs',
    select: 'kernel-sched',
  },
  {
    id: 'pcs-boundary',
    question: {
      en: 'Why does changing a process from 1 LWP to 2 LWPs raise its CPU share?',
      'zh-TW': '為什麼將行程的 LWP 從 1 個增為 2 個會提高它的 CPU 份額？',
    },
    mode: 'pcs',
    select: 'lwps',
    lwpCount: 1,
  },
  {
    id: 'linux-enotsup',
    question: {
      en: 'What happens if you call pthread_attr_setscope(..., PTHREAD_SCOPE_PROCESS) on Linux?',
      'zh-TW': '在 Linux 上呼叫 pthread_attr_setscope(..., PTHREAD_SCOPE_PROCESS) 會發生什麼事？',
    },
    mode: 'scs',
    select: 'user-threads',
    highlightMark: 'enotsup',
  },
];
