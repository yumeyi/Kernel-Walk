import type { Localized } from '@/i18n/locales';
import type { Input } from './engine';

export const PRESETS: { id: string; label: Localized; input: Input }[] = [
  {
    id: 'plain',
    label: { en: 'Passwords stored in plaintext', 'zh-TW': '密碼以明文儲存' },
    input: { scheme: 'plain', attack: 'table', mfa: false },
  },
  {
    id: 'hash-table',
    label: {
      en: 'Plain hashes fall to a precomputed table',
      'zh-TW': '單純雜湊敵不過預先計算的表',
    },
    input: { scheme: 'hash', attack: 'table', mfa: false },
  },
  {
    id: 'salt-table',
    label: { en: 'Salt makes the table useless', 'zh-TW': '加 salt 讓那張表失效' },
    input: { scheme: 'salted', attack: 'table', mfa: false },
  },
  {
    id: 'salt-guess',
    label: {
      en: 'Salted, but weak passwords still fall to guessing',
      'zh-TW': '加了 salt，但薄弱的密碼仍然會被猜中',
    },
    input: { scheme: 'salted', attack: 'guess', mfa: false },
  },
  {
    id: 'slow-guess',
    label: { en: 'A slow hash makes every guess expensive', 'zh-TW': '慢速雜湊讓每次猜測都很貴' },
    input: { scheme: 'slow', attack: 'guess', mfa: false },
  },
  {
    id: 'mfa',
    label: {
      en: 'Cracked passwords, but a second factor blocks the login',
      'zh-TW': '密碼被破解，但第二個因素擋住了登入',
    },
    input: { scheme: 'slow', attack: 'guess', mfa: true },
  },
];
