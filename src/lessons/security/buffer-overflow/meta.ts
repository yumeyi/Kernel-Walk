import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'buffer-overflow',
  chapter: 'security',
  order: 20,
  type: 'step',
  level: 2,
  title: { en: 'Buffer Overflow', 'zh-TW': '緩衝區溢位' },
  summary: {
    en: 'Watch strcpy copy a too-long string over a stack frame: first the buffer, then the saved frame pointer, then the return address — until the function returns somewhere the attacker chose.',
    'zh-TW':
      '看 strcpy 把過長的字串複製到 stack frame 上：先是緩衝區，接著是儲存的 frame pointer，然後是返回位址——直到函式返回到攻擊者指定的地方。',
  },
  tags: [
    'buffer overflow',
    'stack frame',
    'return address',
    'strcpy',
    'memory safety',
    'control-flow hijack',
    '緩衝區溢位',
    '堆疊框', // term-ok: zh search alias
  ],
  prerequisites: ['process-memory-layout', 'security-threats'],
  references: [
    'Aleph One — Smashing the Stack for Fun and Profit (Phrack 49, 1996); CERT C Coding Standard — STR31-C, ARR38-C',
  ],
};

export default meta;
