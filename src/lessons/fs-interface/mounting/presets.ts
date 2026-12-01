import type { Localized } from '@/i18n/locales';
import type { Action } from './engine';

export const PRESETS: { id: string; label: Localized; actions: Action[] }[] = [
  {
    id: 'hide',
    label: { en: 'Mounting hides what was there', 'zh-TW': '掛載會遮蔽原本的內容' },
    actions: [
      { kind: 'lookup', path: '/mnt/old.txt' },
      { kind: 'mount', dev: 'usb', at: '/mnt' },
      { kind: 'lookup', path: '/mnt/old.txt' },
      { kind: 'lookup', path: '/mnt/photo.jpg' },
      { kind: 'umount', dev: 'usb' },
      { kind: 'lookup', path: '/mnt/old.txt' },
    ],
  },
  {
    id: 'busy',
    label: { en: 'Unmounting a busy file system', 'zh-TW': '卸載忙碌的檔案系統' },
    actions: [
      { kind: 'mount', dev: 'usb', at: '/mnt' },
      { kind: 'cd', path: '/mnt/docs' },
      { kind: 'umount', dev: 'usb' },
      { kind: 'cd', path: '/' },
      { kind: 'umount', dev: 'usb' },
    ],
  },
  {
    id: 'two',
    label: { en: 'Two devices, two mount points', 'zh-TW': '兩個裝置、兩個掛載點' },
    actions: [
      { kind: 'mount', dev: 'usb', at: '/mnt' },
      { kind: 'mount', dev: 'cd', at: '/data' },
      { kind: 'lookup', path: '/data/readme.txt' },
      { kind: 'mount', dev: 'cd', at: '/home' },
    ],
  },
  { id: 'empty', label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' }, actions: [] },
];
