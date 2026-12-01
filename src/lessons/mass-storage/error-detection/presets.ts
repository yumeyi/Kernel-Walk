import type { Localized } from '@/i18n/locales';
import type { CodeInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: CodeInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'parity-one',
    label: { en: 'Parity: one flipped bit is detected', 'zh-TW': '同位元：翻轉一個位元可以偵測到' },
    input: { mode: 'parity', data: '10110010', poly: '1011', secded: false, flips: [2] },
  },
  {
    id: 'parity-two',
    label: { en: 'Parity: two flipped bits slip through', 'zh-TW': '同位元：翻轉兩個位元就漏掉了' },
    input: { mode: 'parity', data: '10110010', poly: '1011', secded: false, flips: [2, 5] },
  },
  {
    id: 'crc-burst',
    label: {
      en: 'CRC: a burst of 3 bits is detected',
      'zh-TW': 'CRC：連續 3 個位元的突發錯誤可以偵測',
    },
    input: { mode: 'crc', data: '11010011', poly: '1011', secded: false, flips: [3, 4, 5] },
  },
  {
    id: 'crc-miss',
    label: {
      en: 'CRC: an error pattern equal to the generator slips through',
      'zh-TW': 'CRC：與生成多項式相同的錯誤型態會漏掉',
    },
    input: { mode: 'crc', data: '11010011', poly: '1011', secded: false, flips: [0, 2, 3] },
  },
  {
    id: 'ham-one',
    label: { en: 'Hamming: one flipped bit is corrected', 'zh-TW': '漢明碼：翻轉一個位元可以更正' },
    input: { mode: 'hamming', data: '1011', poly: '1011', secded: false, flips: [4] },
  },
  {
    id: 'ham-two',
    label: {
      en: 'Hamming: two errors are “corrected” wrongly',
      'zh-TW': '漢明碼：兩個錯誤會被「更正」錯',
    },
    input: { mode: 'hamming', data: '1011', poly: '1011', secded: false, flips: [1, 4] },
  },
  {
    id: 'secded',
    label: {
      en: 'SEC-DED: the double error is detected',
      'zh-TW': 'SEC-DED：雙位元錯誤可以偵測到',
    },
    input: { mode: 'hamming', data: '1011', poly: '1011', secded: true, flips: [2, 5] },
  },
];
