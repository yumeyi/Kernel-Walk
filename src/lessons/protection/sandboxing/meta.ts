import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'sandboxing',
  chapter: 'protection',
  order: 70,
  type: 'explorer',
  level: 3,
  title: {
    en: 'Sandboxing and Linux Capabilities',
    'zh-TW': '沙箱與 Linux capabilities',
  },
  summary: {
    en: 'See how Linux splits root’s power into capabilities, filters system calls with seccomp, and stacks namespaces, cgroups and security modules into the sandboxes behind containers and browsers.',
    'zh-TW':
      '看 Linux 如何把 root 的權力拆成 Linux capabilities、用 seccomp 過濾系統呼叫，並把 namespace、cgroup 與安全模組層層疊加，成為容器與瀏覽器背後的沙箱。',
  },
  tags: [
    'sandbox',
    'capabilities',
    'seccomp',
    'seccomp-bpf',
    'namespaces',
    'cgroups',
    'no_new_privs',
    'least privilege',
    '沙箱',
    '最小權限',
  ],
  prerequisites: ['protection-domains', 'rbac-mac'],
  references: [
    'Linux man-pages — capabilities(7), seccomp(2), namespaces(7), cgroups(7); Linux kernel documentation — Seccomp BPF',
  ],
};

export default meta;
