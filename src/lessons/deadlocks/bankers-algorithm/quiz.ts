import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'safe' },
    prompt: {
      en: 'In the first example, P0 has Max = (5, 3, 3) and Allocation = (1, 0, 1). How many instances of resource A does P0 still Need?',
      'zh-TW':
        '第一個範例中，P0 的 Max = (5, 3, 3)、Allocation = (1, 0, 1)。P0 對資源 A 還需要（Need）幾個？',
    },
    answer: 4,
    explanation: {
      en: 'Need = Max − Allocation = (4, 3, 2), so 4 instances of A.',
      'zh-TW': 'Need = Max − Allocation = (4, 3, 2)，所以資源 A 還需要 4 個。',
    },
  },
  {
    kind: 'number',
    tryIt: { preset: 'safe' },
    prompt: {
      en: 'In the first example, how many instances of resource A exist in the system in total (allocated plus available)?',
      'zh-TW': '第一個範例中，系統的資源 A 總共有幾個（已配置加上可用）？',
    },
    answer: 9,
    explanation: {
      en: 'Allocation of A: 1 + 2 + 0 + 3 + 1 = 7, and 2 are available: 9 in total.',
      'zh-TW': '資源 A 的已配置量：1 + 2 + 0 + 3 + 1 = 7，另有 2 個可用，共 9 個。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'unsafe-request' },
    prompt: {
      en: 'P3 asks for (2, 0, 0). That is within its Need and within Available, yet the banker denies it. Why?',
      'zh-TW':
        "P3 請求 (2, 0, 0)。它沒有超過 Need，也沒有超過 Available，但銀行家演算法（banker's algorithm）還是拒絕。為什麼？",
    },
    options: [
      {
        en: 'After granting it, no safe sequence exists: the system could be driven into deadlock',
        'zh-TW': '核准後就找不到任何安全序列：系統可能被推向死結',
      },
      { en: 'It would immediately cause a deadlock', 'zh-TW': '它會立刻造成死結' },
      {
        en: 'Granting it would leave Available at zero for A, which the banker never allows',
        'zh-TW': '批准後 A 的可用量會變成零，而銀行家演算法從不允許這樣',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The check is on safety, not on availability. Afterwards Available would be (0, 2, 3), while every process still needs at least one more A, so none could be guaranteed to finish. An unsafe state does not mean a deadlock has happened — only that it can no longer be ruled out.',
      'zh-TW':
        '檢查的是安全性，不是資源夠不夠。核准後 Available 會變成 (0, 2, 3)，而每個行程都還需要至少一個 A，所以沒有任何行程保證能完成。不安全狀態（unsafe state）不代表死結（deadlock）已經發生，只是無法再排除它發生的可能。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the practical weakness of the banker’s algorithm?',
      'zh-TW': '銀行家演算法在實務上的主要缺點是什麼？',
    },
    options: [
      {
        en: 'Each process must declare its maximum need in advance, and the set of processes is fixed',
        'zh-TW': '每個行程必須事先宣告最大需求，行程集合也必須固定',
      },
      { en: 'It cannot detect an unsafe state', 'zh-TW': '它無法偵測不安全狀態' },
      {
        en: 'Its safety check is exponential in the number of processes, so it is far too slow in practice',
        'zh-TW': '安全性檢查的時間隨行程數呈指數成長，實務上太慢',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Real programs rarely know their maximum demand and processes come and go, so general-purpose systems do not use deadlock avoidance; they prevent deadlocks by design (e.g. lock ordering) or detect and recover. The safety check itself is cheap, O(m · n²) for n processes and m resource types.',
      'zh-TW':
        '真實的程式很少事先知道最大需求，行程也不斷來來去去，所以通用系統不使用死結避免；而是靠設計來預防（如鎖的順序），或是偵測後復原。安全性檢查本身並不貴：n 個行程、m 種資源時是 O(m · n²)。',
    },
  },
];

export default quiz;
