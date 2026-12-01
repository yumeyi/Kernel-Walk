import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What is the defining feature of a paravirtualized guest?',
      'zh-TW': '半虛擬化（paravirtualization）客體（guest）的決定性特徵是什麼？',
    },
    options: [
      {
        en: 'The guest kernel is modified to call the hypervisor explicitly (hypercalls)',
        'zh-TW': '客體核心被修改成明確地呼叫 hypervisor（hypercall）',
      },
      { en: 'It runs without a kernel', 'zh-TW': '它不用核心就能執行' },
      { en: 'It shares the host kernel', 'zh-TW': '它共用主機核心' },
      {
        en: 'It runs unmodified on emulated hardware of a different instruction set',
        'zh-TW': '客體核心完全不需要修改，就能直接在另一種指令集的模擬硬體上執行',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Sharing the host kernel is what containers do; a different instruction set means emulation. Paravirtualization keeps the hardware abstraction but changes the guest to cooperate with the hypervisor.',
      'zh-TW':
        '共用主機（host）核心是容器（container）的做法；不同的指令集則是模擬。半虛擬化保留硬體抽象，但修改客體，讓它與 hypervisor 配合。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does a hypercall usually do better than many separate traps?',
      'zh-TW': '為什麼 hypercall（超級呼叫）通常比許多零碎的 trap（陷阱）好？',
    },
    options: [
      {
        en: 'One deliberate call can carry a whole batch of work, such as many page-table updates',
        'zh-TW': '一次刻意的呼叫可以帶一整批工作，例如許多 page table 更新',
      },
      { en: 'Hypercalls skip the hypervisor', 'zh-TW': 'hypercall 會略過 hypervisor' },
      {
        en: 'A hypercall does not switch modes, so it costs no more than a function call',
        'zh-TW': 'hypercall 不切換模式，成本跟一般函式呼叫差不多',
      },
      { en: 'They are never used', 'zh-TW': '從來沒被使用' },
    ],
    answer: 0,
    explanation: {
      en: 'Each transition into the hypervisor has a fixed cost; batching spreads it across many operations.',
      'zh-TW': '每次進入 hypervisor 都有固定的成本；批次處理把它分攤到許多操作上。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In a split-driver design, where does the frontend driver run?',
      'zh-TW': '在分離式驅動程式的設計中，前端驅動程式在哪裡執行？',
    },
    options: [
      { en: 'In the guest', 'zh-TW': '在客體中' },
      { en: 'In the physical device', 'zh-TW': '在實體裝置中' },
      { en: 'In the hypervisor’s firmware', 'zh-TW': '在 hypervisor 的韌體中' },
      { en: 'On another network', 'zh-TW': '在另一個網路上' },
    ],
    answer: 0,
    explanation: {
      en: 'The frontend in the guest turns I/O requests into entries in a shared ring; the backend on the host or in a driver domain performs them on the real device. In Xen a domain is a virtual machine (VM), and a driver domain is one that owns a real device.',
      'zh-TW':
        '客體中的前端把 I/O 要求變成 shared ring（共享環）中的項目；主機或驅動程式 domain 中的後端，再對真實裝置執行它們。在 Xen 中，domain（域）指的就是一台 VM（virtual machine，虛擬機器），驅動程式 domain 則是擁有真實裝置的那一台。',
    },
  },
];

export default quiz;
