import type { Localized } from '@/i18n/locales';
import type { Action, Mode } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  mode: Mode;
  actions: Action[];
  /** Whether the stack is corrupted after the actions (checked by the engine test). */
  corrupt: boolean;
}

const rep = (thread: 0 | 1, n: number): Action[] => Array.from({ length: n }, () => ({ thread }));

/** T1 reads A and B, is delayed; T2 pops A, pops B, pushes A back; T1 resumes with its stale CAS. */
const ABA = [...rep(0, 3), ...rep(1, 12), ...rep(0, 1)];

export const PRESETS: Preset[] = [
  {
    id: 'aba',
    label: {
      en: 'ABA: the head is A again, so the stale CAS succeeds and corrupts the stack',
      'zh-TW': 'ABA：head 又變回 A，所以過時的 CAS 竟然成功，並破壞了 stack',
    },
    mode: 'plain',
    actions: ABA,
    corrupt: true,
  },
  {
    id: 'tagged',
    label: {
      en: 'The same schedule with a version tag: the CAS fails and T1 retries correctly',
      'zh-TW': '同樣的排程加上版本標籤：CAS 失敗，T1 正確地重試',
    },
    mode: 'tagged',
    actions: [...ABA, ...rep(0, 4)],
    corrupt: false,
  },
  {
    id: 'sequential',
    label: {
      en: 'No interference: T1 pops A with a successful CAS',
      'zh-TW': '沒有干擾：T1 成功以 CAS 彈出 A',
    },
    mode: 'plain',
    actions: rep(0, 4),
    corrupt: false,
  },
];
