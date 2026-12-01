import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'access-matrix-implementation',
  chapter: 'protection',
  order: 40,
  type: 'explorer',
  level: 2,
  title: {
    en: 'Implementing the Access Matrix',
    'zh-TW': '存取矩陣的實作',
  },
  summary: {
    en: 'Store one matrix four ways — global table, access-control lists, capability lists, lock-and-key — and count how many entries each design must examine to answer the questions a system actually asks.',
    'zh-TW':
      '把同一個矩陣用四種方式儲存——全域表、ACL、capability list、鎖與鑰匙——並數出各種設計回答系統實際會問的問題時，必須檢查多少筆項目。',
  },
  tags: [
    'access matrix',
    'ACL',
    'access-control list',
    'capability',
    'capability list',
    'lock-and-key',
    '能力',
    '能力串列', // term-ok: zh search alias
  ],
  prerequisites: ['access-matrix'],
  references: [
    'Hardy — The Confused Deputy (or why capabilities might have been invented), ACM SIGOPS Operating Systems Review 22(4), 1988',
    'Levy — Capability-Based Computer Systems (1984); Watson et al. — Capsicum: Practical Capabilities for UNIX (USENIX Security 2010)',
  ],
};

export default meta;
