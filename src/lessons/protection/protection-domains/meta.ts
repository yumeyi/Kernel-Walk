import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'protection-domains',
  chapter: 'protection',
  order: 20,
  type: 'sim',
  level: 2,
  title: { en: 'Protection Rings and Domains', 'zh-TW': 'Protection ring 與 protection domain' },
  summary: {
    en: 'Move between rings through call gates, watch illegal accesses fault, then switch domains the UNIX way with a setuid program — and see why root privileges and ring 0 are different things.',
    'zh-TW':
      '透過 call gate 在各 ring 之間移動、觀察非法存取如何觸發錯誤，再以 UNIX 的 setuid 程式切換 protection domain，並看出 root 權限與 ring 0 是兩回事。',
  },
  tags: [
    'protection ring',
    'domain',
    'call gate',
    'setuid',
    'effective uid',
    'privilege level',
    '保護環', // term-ok: zh search alias
    '保護域', // term-ok: zh search alias
  ],
  prerequisites: ['protection-principles', 'dual-mode'],
  references: [
    'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3A, Ch. 5 (Protection); Linux man-pages — execve(2), credentials(7)',
  ],
};

export default meta;
