import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'process-states',
  chapter: 'processes',
  order: 20,
  type: 'sim',
  level: 1,
  title: { en: 'Process States', 'zh-TW': '行程狀態' },
  summary: {
    en: 'Trigger admit, dispatch, interrupt, I/O wait, I/O completion, exit and swap events on three processes and see which state transitions are legal — illegal ones are refused with an explanation.',
    'zh-TW':
      '對三個行程觸發 admit、dispatch、interrupt、I/O 等待、I/O 完成、exit 與 swap 事件，看哪些狀態轉換合法，非法的會被拒絕並說明原因。',
  },
  tags: [
    'process state',
    'ready',
    'running',
    'waiting',
    'blocked',
    'suspended',
    'dispatch',
    'state diagram',
    '行程狀態',
  ],
  prerequisites: ['process-memory-layout'],
  references: [
    'Linux man-pages — ps(1) (process state codes); Stallings — Operating Systems: Internals and Design Principles, 9th ed., §3.2 (seven-state model)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
