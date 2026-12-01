import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'process-memory-layout',
  chapter: 'processes',
  order: 10,
  type: 'step',
  level: 1,
  title: { en: 'Processes and Their Memory Layout', 'zh-TW': '行程概念與記憶體布局' },
  summary: {
    en: 'Step through a small C program line by line and watch its text, data, bss, heap and stack regions change — and see the difference between a program and a process.',
    'zh-TW':
      '逐行執行一個小型 C 程式，觀察它的 text、data、bss、heap 與 stack 區域如何變化，並分辨程式與行程的差別。',
  },
  tags: [
    'process',
    'program',
    'address space',
    'text',
    'data',
    'bss',
    'heap',
    'stack',
    'stack frame',
    '行程',
    '記憶體布局',
  ],
  prerequisites: ['what-is-an-os'],
  references: [
    'Linux man-pages — proc(5) (/proc/PID/maps), elf(5); Bryant, O’Hallaron — CS:APP, §7 and §9.7',
  ],
};

export default meta;
