import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'context-switch',
  chapter: 'processes',
  order: 30,
  type: 'step',
  level: 2,
  title: { en: 'The PCB and the Context Switch', 'zh-TW': 'PCB 與 context switch' },
  summary: {
    en: 'Watch the CPU registers being saved into one process control block and loaded from another, with the address-space switch, for a timer preemption, a blocking read and a thread switch — and what each costs.',
    'zh-TW':
      '觀察 CPU 暫存器如何存進一個行程控制區塊、再從另一個載入，包括位址空間的切換，涵蓋計時器搶占、阻塞的 read 與執行緒切換，並看各自的成本。',
  },
  tags: [
    'context switch',
    'PCB',
    'task_struct',
    'registers',
    'page table',
    'TLB',
    'overhead',
    'dispatcher',
    '內容切換', // term-ok: search keyword
    '行程控制區塊',
  ],
  prerequisites: ['process-states', 'timer-protection'],
  references: [
    'Linux kernel source — kernel/sched/core.c (context_switch), arch/x86/kernel/process_64.c (__switch_to); Arpaci-Dusseau — OSTEP ch. 6',
    'Linux kernel documentation — Page Table Isolation (PTI); Spectre Side Channels (admin-guide/hw-vuln/spectre)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
