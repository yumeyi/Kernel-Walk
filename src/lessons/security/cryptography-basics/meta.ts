import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'cryptography-basics',
  chapter: 'security',
  order: 50,
  type: 'explorer',
  level: 2,
  title: { en: 'Cryptography Basics', 'zh-TW': '密碼學基礎' },
  summary: {
    en: 'Compare symmetric and asymmetric encryption, hashes and MACs, then follow how signatures and certificate chains let a computer trust a key it has never seen.',
    'zh-TW':
      '比較對稱式與非對稱式加密、雜湊與訊息鑑別碼，再看簽章與憑證鏈如何讓電腦信任一把它從沒見過的金鑰。',
  },
  tags: [
    'cryptography',
    'symmetric',
    'asymmetric',
    'public key',
    'hash',
    'digital signature',
    'certificate',
    'TLS',
    '密碼學',
    '數位簽章',
    '憑證',
  ],
  prerequisites: ['authentication'],
  references: [
    'NIST FIPS 197 (AES), FIPS 180-4 (SHA-2), FIPS 186-5 (digital signatures); RFC 8446 (TLS 1.3); RFC 5280 (X.509)',
  ],
};

export default meta;
