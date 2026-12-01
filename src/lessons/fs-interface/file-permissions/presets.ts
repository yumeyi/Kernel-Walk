import type { Localized } from '@/i18n/locales';
import type { FileKind } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  mode: number;
  kind: FileKind;
  umask: number;
  aclMask: number;
}

export const PRESETS: Preset[] = [
  {
    id: 'private',
    label: { en: 'Typical file: 0644 (rw-r--r--)', 'zh-TW': '一般檔案：0644（rw-r--r--）' },
    mode: 0o644,
    kind: 'file',
    umask: 0o022,
    aclMask: 0o7,
  },
  {
    id: 'owner-trap',
    label: {
      en: 'Owner is stricter than group: 0070 — the owner is locked out',
      'zh-TW': '擁有者比群組更嚴格：0070，擁有者被擋在外面',
    },
    mode: 0o070,
    kind: 'file',
    umask: 0o022,
    aclMask: 0o7,
  },
  {
    id: 'tmp',
    label: {
      en: 'Shared directory with sticky bit: 1777',
      'zh-TW': '有 sticky bit 的共用目錄：1777',
    },
    mode: 0o1777,
    kind: 'dir',
    umask: 0o077,
    aclMask: 0o7,
  },
  {
    id: 'setuid',
    label: { en: 'Setuid program: 4755 (rwsr-xr-x)', 'zh-TW': 'Setuid 程式：4755（rwsr-xr-x）' },
    mode: 0o4755,
    kind: 'file',
    umask: 0o022,
    aclMask: 0o7,
  },
  {
    id: 'acl-mask',
    label: { en: 'ACL: the mask caps bob’s entry', 'zh-TW': 'ACL：mask 會限制 bob 的項目' },
    mode: 0o640,
    kind: 'file',
    umask: 0o022,
    aclMask: 0o4,
  },
];
