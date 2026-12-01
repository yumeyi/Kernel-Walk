import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'belady', algo: 'fifo' },
    prompt: {
      en: 'Reference string 1 2 3 4 1 2 5 1 2 3 4 5 with 3 frames. How many page faults does FIFO (first in, first out) cause?',
      'zh-TW':
        '參照字串 1 2 3 4 1 2 5 1 2 3 4 5，3 個 frame（頁框）。FIFO（first in, first out，先進先出）會造成幾次 page fault（分頁錯誤）？',
    },
    answer: 9,
    explanation: {
      en: 'Load the Belady preset and step through it: faults on 1 2 3 4 1 2 5, hits on the next 1 and 2, faults on 3 and 4, a hit on 5 — 9 faults.',
      'zh-TW':
        '載入 Belady 範例逐步執行：1 2 3 4 1 2 5 都出錯，接著的 1 與 2 命中，3 與 4 出錯，5 命中，共 9 次。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'dirty', algo: 'esc' },
    prompt: {
      en: 'Enhanced second chance sorts pages by (reference bit, modify bit). Which class does it evict first?',
      'zh-TW':
        '增強型第二次機會（enhanced second chance）依（參照位元，修改位元）把 page（分頁）分類。它最先置換哪一類？',
    },
    options: [
      { en: '(0, 0): not recently used and clean', 'zh-TW': '(0, 0)：最近沒用過且乾淨' },
      { en: '(0, 1): not recently used but dirty', 'zh-TW': '(0, 1)：最近沒用過但已修改' },
      { en: '(1, 0): recently used but clean', 'zh-TW': '(1, 0)：最近用過但乾淨' },
      { en: '(1, 1): recently used and dirty', 'zh-TW': '(1, 1)：最近用過且已修改' },
    ],
    answer: 0,
    explanation: {
      en: 'A (0, 0) page is unlikely to be needed soon and can be dropped without a write-back. (0, 1) comes next: it costs a write to disk. Pages with the reference bit set get a second chance.',
      'zh-TW':
        '(0, 0) 的 page 近期不太會用到，而且不必寫回（write-back）就能丟棄。其次是 (0, 1)：要多一次寫回磁碟。參照位元（reference bit）為 1 的 page 會得到第二次機會。',
    },
  },
  {
    kind: 'number',
    tryIt: { preset: 'mixed', algo: 'lru' },
    prompt: {
      en: 'String 6 3 6 1 2 1 6 4 1 5 6 5 6 4 6 3 2 6 3 4 with 3 frames. How many faults does LRU (least recently used) cause?',
      'zh-TW':
        '字串 6 3 6 1 2 1 6 4 1 5 6 5 6 4 6 3 2 6 3 4，3 個 frame。LRU（least recently used，最近最少使用）會出錯幾次？',
    },
    answer: 11,
    explanation: {
      en: 'LRU: 11 faults, FIFO: 14, OPT: 9. Page 6 is used again and again, so LRU keeps it while FIFO throws it out by age. OPT is the lower bound, but it needs to know the future.',
      'zh-TW':
        'LRU 11 次、FIFO 14 次、OPT 9 次。page 6 一再被使用，LRU 會留住它，FIFO 卻依進入順序把它逐出。OPT 是下限，但它需要知道未來。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does enhanced second chance look at the dirty bit as well as the reference bit?',
      'zh-TW': '為什麼增強型第二次機會除了參照位元，還要看修改位元（dirty bit）？',
    },
    options: [
      {
        en: 'Evicting a clean page needs no write to disk, so it is cheaper than evicting a dirty one',
        'zh-TW': '置換未修改的 page 不必寫回磁碟，比置換已修改的便宜',
      },
      {
        en: 'Dirty pages are about to be written anyway, so evicting them first saves a later write',
        'zh-TW': '已修改的 page 反正就要寫回，先置換它們可以省下之後的寫入',
      },
      { en: 'It makes the algorithm optimal', 'zh-TW': '這會讓演算法變成最佳的' },
    ],
    answer: 0,
    explanation: {
      en: 'Among pages that look equally unused, a clean one can simply be dropped, saving one disk write. Try the last preset and compare the write-backs of FIFO and enhanced second chance in the Compare tab.',
      'zh-TW':
        '在看起來一樣少用的 page 中，未修改的可以直接丟掉，省下一次磁碟寫入。試試最後一個範例，並在「比較」頁籤看 FIFO 與增強型第二次機會的寫回次數。',
    },
  },
];

export default quiz;
