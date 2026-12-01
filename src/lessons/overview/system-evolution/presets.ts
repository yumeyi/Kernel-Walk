import type { Localized } from '@/i18n/locales';
import type { Job } from './engine';
import { JOBS } from './engine';

const cpu = (len: number) => ({ kind: 'cpu' as const, len });
const io = (len: number) => ({ kind: 'io' as const, len });

export const PRESETS: { id: string; label: Localized; jobs: Job[]; quantum: number }[] = [
  {
    id: 'mixed',
    label: { en: 'Three jobs that wait for I/O', 'zh-TW': '三個會等待 I/O 的工作' },
    jobs: JOBS,
    quantum: 2,
  },
  {
    id: 'interactive',
    label: {
      en: 'One long job and two short interactive ones',
      'zh-TW': '一個長工作與兩個短的互動工作',
    },
    jobs: [
      { name: 'A', bursts: [cpu(12)] },
      { name: 'B', bursts: [cpu(1), io(3), cpu(1)] },
      { name: 'C', bursts: [cpu(1), io(2), cpu(1)] },
    ],
    quantum: 2,
  },
];
