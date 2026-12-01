import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'textbook', algo: 'fcfs' },
    prompt: {
      en: 'The head is at cylinder 85 and the queue is 130, 41, 176, 62, 104, 19, 151, 90. How many cylinders does the head travel under FCFS (first-come, first-served)?',
      'zh-TW':
        '磁頭在磁柱（cylinder）85，佇列為 130, 41, 176, 62, 104, 19, 151, 90。FCFS（first-come, first-served，先到先服務）下磁頭總共移動多少個磁柱？',
    },
    answer: 703,
    explanation: {
      en: '45 + 89 + 135 + 114 + 42 + 85 + 132 + 61 = 703. Load the mixed queue and choose FCFS to see the zig-zag.',
      'zh-TW':
        '45 + 89 + 135 + 114 + 42 + 85 + 132 + 61 = 703。載入混合佇列並選 FCFS 就能看到來回鋸齒狀的路徑。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'Same queue, head at 85 moving toward cylinder 0 first. What is the total head movement under LOOK?',
      'zh-TW': '同一個佇列，磁頭在 85 並先往磁柱 0 的方向移動。LOOK 的總移動量是多少？',
    },
    answer: 223,
    explanation: {
      en: 'Down to 19 costs 85 − 19 = 66, then up to 176 costs 176 − 19 = 157: 223. SCAN would go on to cylinder 0 first and cost 261.',
      'zh-TW':
        '往下到 19 花 85 − 19 = 66，再往上到 176 花 176 − 19 = 157，共 223。SCAN 會先走到磁柱 0，總共 261。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which algorithm can starve a request when new requests keep arriving near the head?',
      'zh-TW': '當新的請求不斷出現在磁頭附近時，哪一個演算法可能讓某個請求飢餓（starvation）？',
    },
    options: [
      { en: 'SSTF', 'zh-TW': 'SSTF' },
      { en: 'SCAN', 'zh-TW': 'SCAN' },
      { en: 'C-SCAN', 'zh-TW': 'C-SCAN' },
      { en: 'FCFS', 'zh-TW': 'FCFS' },
    ],
    answer: 0,
    explanation: {
      en: 'SSTF (shortest seek time first) always picks the closest request, so a far request can be postponed indefinitely. The sweeping algorithms (SCAN, C-SCAN, and their LOOK variants) in practice reach every pending request within about one sweep cycle, and FCFS is fair by construction.',
      'zh-TW':
        'SSTF（shortest seek time first，最短尋軌時間優先）永遠挑最近的請求，所以遠處的請求可能被無限期延後。掃描類演算法（SCAN、C-SCAN 及其 LOOK 版本）通常在一個掃描週期內就會經過每個待處理的請求，FCFS 則本來就公平。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is arm scheduling of little use on an SSD (solid-state drive)?',
      'zh-TW': '為什麼磁臂排程對 SSD（solid-state drive，固態硬碟）幾乎沒有幫助？',
    },
    options: [
      {
        en: 'There is no moving head, so distance between requests does not matter',
        'zh-TW': '沒有會移動的磁頭，請求之間的距離不重要',
      },
      {
        en: 'An SSD can only work on one request at a time, so there is nothing to reorder',
        'zh-TW': 'SSD 一次只能處理一個請求，所以沒有東西可以重新排序',
      },
      { en: 'SSDs are always slower than disks', 'zh-TW': 'SSD 一定比硬碟慢' },
    ],
    answer: 0,
    explanation: {
      en: 'Flash has no seek time, so reordering requests by position gains nothing. Linux picks the default scheduler by the number of hardware queues: multi-queue devices such as NVMe (Non-Volatile Memory Express) SSDs get `none`, while single-queue devices, including SATA (Serial Advanced Technology Attachment) SSDs, get mq-deadline, a simple deadline-based scheduler that mainly bounds request latency and merges adjacent requests.',
      'zh-TW':
        '快閃記憶體（flash memory）沒有 seek time（尋軌時間），依位置重排序請求沒有好處。Linux 依硬體佇列數決定預設的排程器（scheduler）：NVMe（Non-Volatile Memory Express）這類多佇列裝置用 `none`；單一佇列的裝置，包括 SATA（Serial Advanced Technology Attachment）介面的 SSD，則用 mq-deadline，這是簡單的 deadline 排程器，主要目的是限制請求延遲並合併相鄰請求。',
    },
  },
];

export default quiz;
