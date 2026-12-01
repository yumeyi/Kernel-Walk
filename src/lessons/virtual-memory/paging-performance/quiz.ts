import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'ma = 100 ns, pft = 5 ms, and one access in 2,000 causes a page fault. What is the effective access time in microseconds? (one decimal)',
      'zh-TW':
        'ma = 100 ns、pft = 5 ms，每 2,000 次存取有 1 次 page fault（分頁錯誤）。有效存取時間（effective access time）是多少微秒？（取一位小數）',
    },
    answer: 2.6,
    tolerance: 0.05,
    explanation: {
      en: 'EAT (effective access time) = 0.9995 × 100 + 0.0005 × 5,000,000 = 99.95 + 2,500 = 2,599.95 ns ≈ 2.6 µs — about 26 times the 100 ns of a fault-free access.',
      'zh-TW':
        'EAT（effective access time，有效存取時間）= 0.9995 × 100 + 0.0005 × 5,000,000 = 99.95 + 2,500 = 2,599.95 ns ≈ 2.6 µs，約為沒有 page fault 時 100 ns 的 26 倍。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'With the same ma and pft, roughly how rare must faults be to keep the slowdown under 10%?',
      'zh-TW': '在相同的 ma 與 pft 下，page fault 大約要多罕見，才能讓變慢幅度低於 10%？',
    },
    options: [
      { en: 'Fewer than 1 in 5,000 accesses', 'zh-TW': '每 5,000 次存取少於 1 次' },
      { en: 'Fewer than 1 in 50,000 accesses', 'zh-TW': '每 50,000 次存取少於 1 次' },
      { en: 'Fewer than 1 in 500,000 accesses', 'zh-TW': '每 500,000 次存取少於 1 次' },
      { en: 'Fewer than 1 in 5,000,000 accesses', 'zh-TW': '每 5,000,000 次存取少於 1 次' },
    ],
    answer: 2,
    explanation: {
      en: '110 > 100 + 4,999,900 · p gives p < 10 / 4,999,900 ≈ 2 × 10⁻⁶, i.e. at most one fault per 499,990 accesses.',
      'zh-TW':
        '110 > 100 + 4,999,900 · p，得 p < 10 / 4,999,900 ≈ 2 × 10⁻⁶，也就是每 499,990 次存取最多 1 次。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which change helps EAT the most when faults are frequent?',
      'zh-TW': '當 page fault 很頻繁時，哪一項改變對 EAT 幫助最大？',
    },
    options: [
      { en: 'Making DRAM 20% faster', 'zh-TW': '讓 DRAM 快 20%' },
      {
        en: 'Making the page-fault service time shorter or faults rarer',
        'zh-TW': '縮短 page fault 處理時間，或讓 page fault 更少',
      },
      { en: 'Using a larger TLB only', 'zh-TW': '只加大 TLB' },
      {
        en: 'Raising the degree of multiprogramming, so the CPU has other work during each fault',
        'zh-TW': '提高 degree of multiprogramming，讓 CPU 在每次錯誤期間都有其他工作可做',
      },
    ],
    answer: 1,
    explanation: {
      en: 'The p · pft term dominates: pft is tens of thousands of times ma, so even a small p makes that term many times larger than ma. Faster storage (SSD, solid-state drive) or fewer faults (more frames, better replacement, locality) is what matters. Raising multiprogramming usually increases faults.',
      'zh-TW':
        'p · pft 這一項是主因：pft 是 ma 的數萬倍，即使 p 很小，這一項也比 ma 大上許多倍。更快的儲存裝置（SSD，solid-state drive，固態硬碟）或更少的 page fault（更多 frame（頁框）、更好的置換演算法、良好的區域性）才是關鍵。提高 degree of multiprogramming（多元程式程度）通常反而會增加 page fault。',
    },
  },
];

export default quiz;
