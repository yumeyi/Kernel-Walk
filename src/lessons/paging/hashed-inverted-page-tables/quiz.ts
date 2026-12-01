import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A machine has 64 MiB of physical memory and 4 KiB pages. How many entries does its inverted page table have?',
      'zh-TW':
        '某機器有 64 MiB 實體記憶體（physical memory）、4 KiB page（分頁）。它的 inverted page table（反向頁表）有幾個項目？',
    },
    answer: 16384,
    explanation: {
      en: 'One entry per frame: 64 MiB / 4 KiB = 2²⁶ / 2¹² = 2¹⁴ = 16 384, no matter how large the virtual address space is.',
      'zh-TW':
        '每個 frame（頁框）一個項目：64 MiB / 4 KiB = 2²⁶ / 2¹² = 2¹⁴ = 16384，與虛擬位址空間（virtual address space）多大無關。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why must an inverted page table entry store the process id as well as the page number?',
      'zh-TW': '為什麼 inverted page table 的項目除了 page number，還要存行程編號？',
    },
    options: [
      {
        en: 'There is only one table for all processes, and different processes use the same page numbers',
        'zh-TW': '所有行程共用一張表，而不同行程會使用相同的 page number',
      },
      {
        en: 'The frame number is computed from the process id, so it must be stored in the entry',
        'zh-TW': 'frame number 是由行程編號算出來的，所以必須存在項目裡',
      },
      { en: 'To store the permission bits', 'zh-TW': '為了存放權限位元' },
    ],
    answer: 0,
    explanation: {
      en: 'Page 4 of P1 and page 4 of P2 are different pages in different frames. The pair (pid, page) identifies a page, and the index of the matching entry is its frame.',
      'zh-TW':
        'P1 的 page 4 與 P2 的 page 4 是不同的 page，放在不同的 frame。（行程編號，page）這一對才能識別 page，相符項目的索引就是 frame number。',
    },
  },
  {
    kind: 'number',
    tryIt: { preset: 'collisions', mode: 'hashed' },
    prompt: {
      en: 'Load the Collisions example in Hashed mode (4 buckets). How many comparisons does the lookup of page 12 of P1 need?',
      'zh-TW':
        '以「Hashed page table」模式載入「碰撞」範例（4 個桶）。查詢 P1 的 page 12 需要比較幾次？',
    },
    answer: 3,
    explanation: {
      en: '4, 8 and 12 all hash to bucket 0 of P1’s table, in the chain 4 → 8 → 12, so page 12 is found after 3 comparisons. P2’s page 4 is in another process’s table and does not count.',
      'zh-TW':
        '4、8、12 都雜湊（hash）到 P1 的表的第 0 個桶，鏈是 4 → 8 → 12，所以比較 3 次找到 page 12。P2 的 page 4 在另一個行程的表中，不計入。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is a drawback of a plain inverted page table compared with per-process page tables?',
      'zh-TW': '與每個行程一張 page table（頁表）相比，單純的 inverted page table 有什麼缺點？',
    },
    options: [
      {
        en: 'Each frame has one (pid, page) owner, so sharing is hard, and pages not in memory need another table',
        'zh-TW': '每個 frame 只記一個擁有者，難以共用；不在記憶體的 page 還需另一張表',
      },
      {
        en: 'Its size grows with every process’s virtual address space, so 64-bit systems cannot afford it',
        'zh-TW': '它的大小會隨每個行程的虛擬位址空間一起增長，因此 64 位元系統根本負擔不起',
      },
      { en: 'It cannot be used with a TLB', 'zh-TW': '無法搭配 TLB 使用' },
    ],
    answer: 0,
    explanation: {
      en: 'The table size depends on physical memory only, and a TLB (translation look-aside buffer) still caches translations. But each entry names one owner, so shared pages (see page protection and sharing) need extra tricks, and swapped-out pages need an external per-process table.',
      'zh-TW':
        '表的大小只取決於實體記憶體，TLB（translation look-aside buffer，轉譯後備緩衝區）也照樣能快取轉換結果。但每個項目只記一個擁有者，所以 shared page（見「Page 的保護與共享」）需要額外技巧，被換出（swap out）的 page 也需要外部的每行程 page table。',
    },
  },
];

export default quiz;
