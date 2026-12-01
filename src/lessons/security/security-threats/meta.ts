import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'security-threats',
  chapter: 'security',
  order: 10,
  type: 'explorer',
  level: 1,
  title: { en: 'Threats and the Attack Surface', 'zh-TW': '威脅與攻擊面' },
  summary: {
    en: 'Learn the security goals — confidentiality, integrity, availability and more — and see how threats arise at the program, system, network and human levels.',
    'zh-TW':
      '認識安全的目標——機密性、完整性、可用性等——並看威脅如何在程式、系統、網路與人這幾個層次出現。',
  },
  tags: [
    'security',
    'threat',
    'attack surface',
    'confidentiality',
    'integrity',
    'availability',
    'CIA triad',
    '安全',
    '威脅',
    '攻擊面',
  ],
  prerequisites: ['protection-principles'],
  references: [
    'NIST — Glossary of key information security terms (NISTIR 7298); Saltzer & Schroeder — The Protection of Information in Computer Systems (1975)',
  ],
};

export default meta;
