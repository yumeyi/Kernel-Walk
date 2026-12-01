import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'error-detection',
  chapter: 'mass-storage',
  order: 70,
  type: 'sim',
  level: 2,
  title: { en: 'Error Detection and Correction', 'zh-TW': '錯誤偵測與更正' },
  summary: {
    en: 'Flip bits in a stored or transmitted word and watch a parity bit, a CRC and a Hamming code react: which errors they detect, which slip through, and how a Hamming code repairs a single flipped bit.',
    'zh-TW':
      '在儲存或傳輸的資料中翻轉位元，看同位元、CRC 與漢明碼如何反應：哪些錯誤偵測得到、哪些漏掉，以及漢明碼如何修好單一位元的錯誤。',
  },
  tags: [
    'parity',
    'CRC',
    'checksum',
    'Hamming code',
    'ECC',
    'SECDED',
    'error correction',
    '同位元',
    '漢明碼',
    '錯誤更正碼',
  ],
  prerequisites: ['hdd'],
  references: [
    'Hamming — Error Detecting and Error Correcting Codes (Bell System Technical Journal, 1950)',
    'Peterson, Brown — Cyclic Codes for Error Detection (Proc. IRE, 1961)',
  ],
};

export default meta;
