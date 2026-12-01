import type { Localized } from '@/i18n/locales';
import type { CloneFlags } from './model';

export interface ClonePreset {
  id: string;
  label: Localized;
  flags: CloneFlags;
}

export const PRESETS: ClonePreset[] = [
  {
    id: 'fork',
    label: { en: 'fork() — new process', 'zh-TW': 'fork() — 新行程' },
    flags: { vm: false, fs: false, files: false, sighand: false, thread: false },
  },
  {
    id: 'pthread',
    label: { en: 'pthread_create() — 1:1 thread', 'zh-TW': 'pthread_create() — 一對一執行緒' },
    flags: { vm: true, fs: true, files: true, sighand: true, thread: true },
  },
  {
    id: 'vfork-style',
    label: { en: 'Share memory only (CLONE_VM)', 'zh-TW': '僅共用記憶體（CLONE_VM）' }, // term-ok: 共用 is a verb here
    flags: { vm: true, fs: false, files: false, sighand: false, thread: false },
  },
  {
    id: 'shared-files',
    label: { en: 'Shared memory + fds (hybrid)', 'zh-TW': '共用記憶體 + 檔案描述子（混合）' }, // term-ok: 共用 is a verb here
    flags: { vm: true, fs: false, files: true, sighand: false, thread: false },
  },
  {
    id: 'invalid-thread',
    label: { en: 'CLONE_THREAD alone → EINVAL', 'zh-TW': '單獨 CLONE_THREAD → EINVAL' },
    flags: { vm: false, fs: false, files: false, sighand: false, thread: true },
  },
];
