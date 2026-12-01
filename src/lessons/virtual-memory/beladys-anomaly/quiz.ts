import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'belady' },
    prompt: {
      en: 'FIFO (first in, first out) on the string 1 2 3 4 1 2 5 1 2 3 4 5: how many page faults with 4 frames? (Load the Belady’s string example and read the table.)',
      'zh-TW':
        'FIFO（first in, first out，先進先出）處理字串 1 2 3 4 1 2 5 1 2 3 4 5：4 個 frame（頁框）時有幾次 page fault（分頁錯誤）？（載入「Belady 字串」範例並查看表格。）',
    },
    answer: 10,
    explanation: {
      en: 'With 3 frames FIFO faults 9 times, with 4 frames 10 times: one more frame, more faults. That is Belady’s anomaly.',
      'zh-TW':
        'FIFO 在 3 個 frame 時錯誤 9 次，在 4 個 frame 時錯誤 10 次：多一個 frame，錯誤反而更多。這就是 Belady 異常。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does the inclusion property of a stack algorithm say?',
      'zh-TW': 'Stack（堆疊）演算法的包含性質說的是什麼？',
    },
    options: [
      {
        en: 'The pages held with n frames are always a subset of those held with n + 1 frames',
        'zh-TW': 'n 個 frame 時保存的 page，永遠是 n + 1 個 frame 時所保存 page 的子集合',
      },
      {
        en: 'The pages held with n + 1 frames are always a subset of those held with n frames',
        'zh-TW': 'n + 1 個 frame 時保存的 page，永遠是 n 個 frame 時所保存 page 的子集合',
      },
      {
        en: 'The most recently used page is always on top of the memory',
        'zh-TW': '最近使用的 page 永遠在記憶體的最上方',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Every page that would be resident with fewer frames is also resident with more frames, so extra memory can only turn faults into hits. Step through FIFO on Belady’s string and watch the red page appear in the smaller memory only.',
      'zh-TW':
        '較少 frame 時留在記憶體中的 page（分頁），frame 更多時也一定在，所以多出來的記憶體只會把錯誤變成命中。對 Belady 字串逐步執行 FIFO，就能看到紅色的 page 只出現在較小的記憶體。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which of these policies can never show Belady’s anomaly?',
      'zh-TW': '下列哪一種策略絕不會出現 Belady 異常？',
    },
    options: [
      { en: 'FIFO and LRU', 'zh-TW': 'FIFO 與 LRU' },
      { en: 'FIFO and OPT', 'zh-TW': 'FIFO 與 OPT' },
      { en: 'LRU and OPT', 'zh-TW': 'LRU 與 OPT' },
    ],
    answer: 2,
    explanation: {
      en: 'LRU (least recently used) and OPT are stack algorithms: they rank pages by a priority (recency, next use) that does not depend on the number of frames. FIFO ranks by arrival time in this particular memory, which does.',
      'zh-TW':
        'LRU（least recently used，最近最少使用）與 OPT 是 stack 演算法：它們依與 frame 數無關的優先順序（最近使用、下次使用）排序 page。FIFO 依 page 進入這塊特定記憶體的時間排序，會受 frame 數影響。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Second-chance (clock) replacement can also show the anomaly. Why?',
      'zh-TW': '第二次機會（clock）置換也可能出現這種異常。為什麼？',
    },
    options: [
      {
        en: 'It evicts by recency like LRU, so it inherits all of LRU’s properties',
        'zh-TW': '它依最近使用的程度置換，和 LRU 一樣，所以繼承 LRU 的所有性質',
      },
      {
        en: 'It keeps FIFO’s arrival order, so it is not a stack algorithm',
        'zh-TW': '它保留 FIFO 的進入順序，所以不是 stack 演算法',
      },
      {
        en: 'It must write dirty pages back, and that changes the fault count',
        'zh-TW': '它必須寫回 dirty page，而這會改變錯誤次數',
      },
    ],
    answer: 1,
    explanation: {
      en: 'Clock keeps the arrival order of FIFO and only gives referenced pages a second chance, so the memory contents with n and n + 1 frames need not nest. (If a page’s reference bit is set when it is loaded, clock produces exactly FIFO’s 9 and 10 faults on Belady’s string.)',
      'zh-TW':
        'Clock 保留 FIFO 的進入順序，只是讓被參照過的 page 多一次機會，所以 n 與 n + 1 個 frame 時的記憶體內容不一定互相包含。（如果 page 載入時參照位元就設為 1，clock 在 Belady 字串上的結果和 FIFO 完全相同：9 次與 10 次。）',
    },
  },
];

export default quiz;
