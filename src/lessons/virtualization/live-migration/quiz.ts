import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'Migrate a 4096 MB VM (virtual machine) over a 1000 MB/s link. The guest dirties 200 MB/s. How many MB must round 2 of pre-copy send?',
      'zh-TW':
        '透過 1000 MB/s 的連線遷移一台 4096 MB 的 VM（virtual machine，虛擬機器）。客體（guest）每秒改寫 200 MB。pre-copy（預先複製）的第 2 輪必須傳送幾 MB？',
    },
    answer: 819.2,
    tolerance: 0.5,
    unit: 'MB',
    tryIt: { preset: 'typical' },
    explanation: {
      en: 'Round 1 takes 4096 / 1000 = 4.096 s, during which the guest dirties 200 × 4.096 = 819.2 MB. That is what round 2 sends — a factor r = 200 / 1000 = 0.2 of the previous round.',
      'zh-TW':
        '第 1 輪花 4096 / 1000 = 4.096 秒，期間客體改寫了 200 × 4.096 = 819.2 MB。那就是第 2 輪要傳的量——是上一輪的 r = 200 / 1000 = 0.2 倍。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'When does pre-copy migration fail to converge?',
      'zh-TW': 'pre-copy 遷移在什麼時候無法收斂？',
    },
    options: [
      {
        en: 'When the guest dirties memory about as fast as, or faster than, the network can copy it',
        'zh-TW': '當客體改寫記憶體的速度與網路複製的速度差不多，或比它更快時',
      },
      {
        en: 'When the VM has little memory, because a few rounds cannot amortize the final pause time',
        'zh-TW': 'VM 很小的時候，因為少數幾輪無法攤平最後的暫停時間',
      },
      { en: 'When the guest is idle', 'zh-TW': '當客體閒置時' },
      { en: 'It always converges', 'zh-TW': '它一定會收斂' },
    ],
    answer: 0,
    explanation: {
      en: 'Each round sends what the previous round left dirty; the volume shrinks only if dirty rate < bandwidth. Otherwise the migration must pause the guest for a long copy, throttle the guest (auto-converge), or switch to post-copy.',
      'zh-TW':
        '每一輪傳送的是上一輪留下的 dirty page（髒分頁）；只有在改寫速率小於頻寬時，量才會縮小。否則遷移必須暫停客體做一次很長的複製、讓客體慢下來（auto-converge），或改用 post-copy（事後複製）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main difference between pre-copy and post-copy migration?',
      'zh-TW': 'pre-copy 與 post-copy 遷移的主要差別是什麼？',
    },
    options: [
      {
        en: 'Post-copy starts the guest on the destination first and fetches missing pages on demand',
        'zh-TW': 'post-copy 先在目的地啟動客體，缺少的 page 再按需要抓取',
      },
      { en: 'Post-copy never uses the network', 'zh-TW': 'post-copy 完全不用網路' },
      {
        en: 'Pre-copy pauses the guest for the whole copy, while post-copy copies while it runs',
        'zh-TW': 'pre-copy 在整個複製期間都暫停客體，post-copy 則在執行中複製',
      },
      { en: 'There is no difference', 'zh-TW': '沒有差別' },
    ],
    answer: 0,
    explanation: {
      en: 'Post-copy guarantees convergence (each page moves once) but a page fault on the destination waits for the network, and if either host fails mid-way the VM is lost because no complete copy remains.',
      'zh-TW':
        'post-copy 保證收斂（每個 page 只搬一次），但目的地的 page fault（分頁錯誤）要等網路，而且如果任一台主機在中途失效，VM 就會遺失，因為沒有任何完整的副本留下來。',
    },
  },
];

export default quiz;
