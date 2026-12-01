import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: '50 free frames are split by proportional allocation between an 8-page and a 115-page process. How many frames does the smaller one get? (round down)',
      'zh-TW':
        '50 個 free frame 依「比例配置」分給一個 8 頁與一個 115 頁的行程。較小的行程得到幾個 frame（頁框）？（無條件捨去）',
    },
    answer: 3,
    explanation: {
      en: 'a₁ = ⌊8 / 123 × 50⌋ = ⌊3.252…⌋ = 3 and a₂ = ⌊115 / 123 × 50⌋ = ⌊46.748…⌋ = 46. One frame stays in the free pool.',
      'zh-TW':
        'a₁ = ⌊8 / 123 × 50⌋ = ⌊3.252…⌋ = 3，a₂ = ⌊115 / 123 × 50⌋ = ⌊46.748…⌋ = 46，剩下 1 個 frame 留在空閒池。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is equal allocation a poor fit when process sizes differ a lot?',
      'zh-TW': '行程大小差異很大時，為什麼平均配置不適合？',
    },
    options: [
      { en: 'It violates the architectural minimum', 'zh-TW': '它違反了硬體決定的最少數量' },
      {
        en: 'A small process gets frames it can never use while a large one is starved',
        'zh-TW': '小行程分到用不完的 frame，大行程卻不夠用',
      },
      {
        en: 'It cannot be combined with global replacement, so frames can never move between processes',
        'zh-TW': '它無法搭配全域置換，frame 因此永遠不能在行程之間移動',
      },
      { en: 'It needs the future reference string', 'zh-TW': '它需要知道未來的參照字串' },
    ],
    answer: 1,
    explanation: {
      en: 'Equal shares ignore need: an 8-page process cannot use 25 frames, yet a 115-page process with 25 frames faults a lot. Proportional or priority allocation follows need better.',
      'zh-TW':
        '平均份額忽略需求：8 頁的行程用不到 25 個 frame，而 115 頁的行程只拿到 25 個就會頻繁發生 page fault（分頁錯誤）。比例或優先權配置更貼近需求。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which statement about global versus local replacement is correct?',
      'zh-TW': '關於全域與區域置換，哪個敘述正確？',
    },
    options: [
      {
        en: 'With global replacement a process’s execution time can depend on other processes’ behavior',
        'zh-TW': '全域置換下，行程的執行時間可能受其他行程行為影響',
      },
      {
        en: 'Local replacement lets a process take frames from others, but only when they are idle for long',
        'zh-TW': '區域置換讓行程可以拿走其他行程的 frame，但只限長時間閒置的 frame',
      },
      {
        en: 'Global replacement always gives the same page-fault count as local replacement',
        'zh-TW': '全域置換的 page fault 次數一定與區域置換相同',
      },
      {
        en: 'Local replacement can never leave frames unused',
        'zh-TW': '區域置換絕不會讓 frame 閒置',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Global replacement picks the victim from all frames, so a memory-hungry neighbor can evict your pages and the same program may run at different speeds. Local replacement is predictable but may leave frames idle when a process does not need its whole share.',
      'zh-TW':
        '全域置換從所有 frame 中挑選犧牲者（victim），因此愛搶記憶體的鄰居會逐出你的 page（分頁），同一個程式的速度會忽快忽慢。區域置換較可預測，但行程用不完份額時 frame 可能閒置。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'An instruction that straddles a page boundary has 2 memory operands, each with one level of indirection; nothing else straddles. What is the minimum number of frames?',
      'zh-TW':
        '某道指令跨越 page 邊界，有 2 個記憶體運算元，每個都有一層間接定址，其他都不跨越 page 邊界。最少需要幾個 frame？',
    },
    answer: 6,
    explanation: {
      en: '2 (instruction) + 2 operands × (1 + 1) references × 1 page = 6 frames, all of which must be resident at once.',
      'zh-TW': '2（指令）+ 2 個運算元 × (1 + 1) 次參照 × 1 頁 = 6 個 frame，且必須同時在記憶體中。',
    },
  },
];

export default quiz;
