import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A buddy allocator (smallest block 4 KB) gets a request for 19 KB. How many KB of the block it hands out are wasted?',
      'zh-TW':
        '夥伴配置器（buddy allocator，最小區塊 4 KB）收到 19 KB 的請求。發放出去的區塊中有幾 KB 被浪費？',
    },
    answer: 13,
    unit: 'KB',
    explanation: {
      en: '19 KB rounds up to 32 KB, the next power of two. 32 − 19 = 13 KB are internal fragmentation.',
      'zh-TW':
        '19 KB 向上取整成 2 的冪次 32 KB，32 − 19 = 13 KB 是內部碎片（internal fragmentation）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A free 16 KB block sits at address 48 KB. Where is its buddy?',
      'zh-TW': '一個 16 KB 的空閒區塊位於位址 48 KB。它的夥伴在哪裡？',
    },
    options: [
      { en: '32 KB', 'zh-TW': '32 KB' },
      { en: '64 KB', 'zh-TW': '64 KB' },
      { en: '16 KB', 'zh-TW': '16 KB' },
      { en: '56 KB', 'zh-TW': '56 KB' },
    ],
    answer: 0,
    explanation: {
      en: 'The buddy address is the block address XOR (exclusive OR) its size: 48 XOR 16 = 32. Both blocks came from splitting the 32 KB block at 32 KB, so they coalesce into it if both are free.',
      'zh-TW':
        '夥伴的位址是區塊位址與區塊大小做 XOR（exclusive OR，互斥或）：48 XOR 16 = 32。這兩個區塊是由位於 32 KB 的 32 KB 區塊切開而來，若兩者都空閒就能合併回去。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does a slab cache keep empty slabs instead of freeing them at once?',
      'zh-TW': '為什麼 slab 快取不會一變空就立刻釋放 slab？',
    },
    options: [
      {
        en: 'So the next allocation of that object type is fast and needs no page allocation',
        'zh-TW': '讓下一次同型別物件的配置很快，不必再向 page 配置器要 page',
      },
      { en: 'Because empty slabs cannot be freed', 'zh-TW': '因為空的 slab 無法被釋放' },
      { en: 'To avoid internal fragmentation', 'zh-TW': '為了避免內部碎片' },
      {
        en: 'Freeing a slab would require a TLB shootdown on every CPU, which is far too expensive',
        'zh-TW': '釋放 slab 需要在每顆 CPU 上做 TLB shootdown，成本太高',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Allocations and frees of the same type come in bursts. Keeping a few empty slabs (and the initialized objects in them) makes the next allocation cheap; under memory pressure they are reaped.',
      'zh-TW':
        '同一型別物件的配置與釋放常成批出現。留下幾個空的 slab（以及裡面已初始化的物件），下一次配置就很便宜；記憶體吃緊時才會回收它們。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main advantage of a slab cache over a buddy allocator for small kernel objects?',
      'zh-TW': '對於核心的小型物件，slab 快取比夥伴配置器的主要優點是什麼？',
    },
    options: [
      {
        en: 'Objects fit their slots exactly, so nothing is lost to power-of-two rounding',
        'zh-TW': '物件剛好放進大小相同的格子，不會因為取 2 的次方而浪費',
      },
      { en: 'It can allocate any size', 'zh-TW': '它可以配置任意大小' },
      {
        en: 'It allocates directly from free physical pages without asking the page allocator',
        'zh-TW': '它直接從空閒的 frame 配置，完全不經過 page 配置器',
      },
      { en: 'It never needs to lock', 'zh-TW': '它永遠不需要上鎖' },
    ],
    answer: 0,
    explanation: {
      en: 'Each slab is cut into exactly-sized slots for one object type, so a request wastes nothing, and any freed slot fits the next request of that type. Slabs themselves are still obtained from the page (buddy) allocator.',
      'zh-TW':
        '每個 slab 都依單一物件型別切成大小剛好的槽，所以請求不會浪費空間，任何釋放出來的槽都能放下同型別的下一個請求。slab 本身仍然是向 page（分頁）配置器，也就是夥伴配置器取得的。',
    },
  },
];

export default quiz;
