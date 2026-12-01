import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'On Linux, what makes the kswapd thread wake up?',
      'zh-TW': '在 Linux 上，什麼情況會喚醒 kswapd 執行緒？',
    },
    options: [
      { en: 'Free memory dropping below the low watermark', 'zh-TW': '空閒記憶體低於 low 水位線' },
      { en: 'Any page fault', 'zh-TW': '任何一次 page fault' },
      { en: 'A process calling exit()', 'zh-TW': '行程呼叫 exit()' },
      {
        en: 'The swap space becoming full, so it can start freeing swap slots',
        'zh-TW': '交換空間滿了，它要開始釋放交換槽',
      },
    ],
    answer: 0,
    explanation: {
      en: 'kswapd wakes when the free count falls below the low watermark and goes back to sleep above the high watermark. Below the min watermark an allocating process has to reclaim memory itself (direct reclaim).',
      'zh-TW':
        '空閒數低於 low 水位線時喚醒 kswapd，超過 high 水位線才再睡。低於 min 水位線時，配置者必須自己回收記憶體（直接回收）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A page was trimmed from a Windows process’s working set into the standby list. The process touches it again. What happens?',
      'zh-TW':
        '某個 page（分頁）被從 Windows 行程的工作集（working set）修剪到 standby 串列，行程又碰到它。會發生什麼事？',
    },
    options: [
      {
        en: 'A soft fault: the page returns to the working set without disk I/O',
        'zh-TW': 'soft page fault：page 不經磁碟 I/O 就回到工作集',
      },
      {
        en: 'A hard fault: standby pages must be read back from the page file before use',
        'zh-TW': 'hard page fault：Standby 串列中的 page 必須先從 page file 讀回才能使用',
      },
      { en: 'The process is terminated', 'zh-TW': '行程被終止' },
      { en: 'The page is zeroed and the data is lost', 'zh-TW': 'page 被清零，資料遺失' },
    ],
    answer: 0,
    explanation: {
      en: 'Standby pages are clean and still in memory with their contents, so reclaiming one is just a page-table fix-up. Only when the page has been repurposed does a later access need real I/O.',
      'zh-TW':
        'Standby page 是乾淨的，內容仍在記憶體中，所以收回它只是修正 page table（頁表）。只有該 page 已被挪用之後，再存取才需要真正的 I/O。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why must the page Windows uses for a demand-zero fault be zeroed first?',
      'zh-TW': '為什麼 Windows 處理需求填零的錯誤時，使用的 page 必須先清零？',
    },
    options: [
      {
        en: 'So a process can never read another process’s old data',
        'zh-TW': '讓行程永遠讀不到別的行程留下的舊資料',
      },
      {
        en: 'Because zeroed pages compress better, which saves memory in the standby list',
        'zh-TW': '因為填零的 page 比較好壓縮，可以在 Standby 串列中節省記憶體',
      },
      { en: 'Because the TLB requires it', 'zh-TW': '因為 TLB 要求如此' },
      { en: 'To save page-table space', 'zh-TW': '為了節省 page table 空間' },
    ],
    answer: 0,
    explanation: {
      en: 'A frame may hold another process’s secrets. Zeroing prevents the leak, and the zero-page thread does it ahead of time so a demand-zero fault is quick.',
      'zh-TW':
        'frame（頁框）裡可能留有別的行程的機密。清零可避免洩漏，而清零執行緒會事先做好，讓需求填零的錯誤很快完成。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'When is compressing a page in RAM a poor idea?',
      'zh-TW': '什麼時候在 RAM 中壓縮 page 不是好主意？',
    },
    options: [
      {
        en: 'When the data is already compressed or encrypted and barely shrinks',
        'zh-TW': '資料本來就已壓縮或已加密，幾乎壓不小的時候',
      },
      { en: 'When the page is full of zeros', 'zh-TW': 'page 全是零的時候' },
      {
        en: 'When the system has a slow hard disk, because decompressing is slower than reading it',
        'zh-TW': '系統的硬碟很慢時，因為解壓縮比從硬碟讀取還慢',
      },
      { en: 'When the page holds text', 'zh-TW': 'page 放的是文字的時候' },
    ],
    answer: 0,
    explanation: {
      en: 'The compressed copy would take almost as much memory as the original, so the CPU time is wasted: such pages gain nothing from compression. Zero pages and text compress very well, and compression helps most when the disk is slow.',
      'zh-TW':
        '壓縮後的副本幾乎和原本一樣大，CPU 時間就白費了，這類 page 壓縮沒有好處。全零 page 與文字壓縮效果很好，磁碟越慢，壓縮的幫助越大。',
    },
  },
];

export default quiz;
