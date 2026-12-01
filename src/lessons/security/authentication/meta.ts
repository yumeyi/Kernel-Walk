import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'authentication',
  chapter: 'security',
  order: 40,
  type: 'sim',
  level: 1,
  title: { en: 'User Authentication', 'zh-TW': '使用者驗證' },
  summary: {
    en: 'Steal a password database and try to crack it: compare plaintext, plain hashes, salted hashes and slow hashes against precomputed tables and per-user guessing, then see what a second factor changes.',
    'zh-TW':
      '偷走一份密碼資料庫並嘗試破解：比較明文、單純雜湊、加 salt 的雜湊與慢速雜湊，在預先計算的表與逐一猜測下的表現，再看第二個因素改變了什麼。',
  },
  tags: [
    'authentication',
    'password',
    'hash',
    'salt',
    'rainbow table',
    'key stretching',
    'multi-factor',
    '驗證',
    '密碼雜湊',
    '加鹽', // term-ok: zh search alias
  ],
  prerequisites: ['security-threats'],
  references: [
    'OWASP — Password Storage Cheat Sheet; NIST SP 800-63B-4 (2025) — Digital Identity Guidelines: Authentication and Authenticator Management; Morris & Thompson — Password Security: A Case History (CACM, 1979)',
  ],
};

export default meta;
