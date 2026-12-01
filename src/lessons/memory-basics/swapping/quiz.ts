import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A 300 MB process is swapped out to a disk that transfers 200 MB/s and another 300 MB process is swapped in. How many seconds do the two transfers take in total (ignoring seek time)?',
      'zh-TW':
        '一個 300 MB 的行程被換出（swap out）到傳輸速度 200 MB/s 的磁碟，另一個 300 MB 的行程被換入（swap in）。兩次傳輸合計花幾秒，忽略 seek time（尋軌時間）？',
    },
    answer: 3,
    unit: { en: 's', 'zh-TW': '秒' },
    explanation: {
      en: '300 MB / 200 MB/s = 1.5 s for the swap-out plus 1.5 s for the swap-in: 3 s of context-switch time, during which the CPU does no useful work.',
      'zh-TW':
        '300 MB / 200 MB/s = 1.5 秒（換出），再加 1.5 秒（換入）：共 3 秒的 context switch（內容切換）時間，期間 CPU 沒做任何有用的工作。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which choice most reduces the data moved each time a process is swapped in or out?',
      'zh-TW': '哪一項做法最能減少每次換入或換出行程時搬移的資料量？',
    },
    options: [
      { en: 'Longer time slices', 'zh-TW': '加長時間配額' },
      {
        en: 'Swapping only the pages in use instead of whole processes',
        'zh-TW': '只交換使用中的 page，而不是整個行程',
      },
      {
        en: 'Swapping out the process that has been in memory the longest',
        'zh-TW': '換出在記憶體中待得最久的那個行程',
      },
      { en: 'Using a larger page size', 'zh-TW': '使用更大的 page size' },
    ],
    answer: 1,
    explanation: {
      en: 'Most of a process is not needed in a given time slice. Moving only the working set cuts the transferred data (and time) dramatically; that is what paging systems do. A longer time quantum means fewer swaps, so less data in total, but each swap still moves the whole process, and response time suffers.',
      'zh-TW':
        '一個行程在某個時間配額（time quantum）中大部分的內容都用不到。只搬移工作集（working set）可以大幅減少傳輸的資料量（與時間），這正是 paging（分頁）系統的做法。加長時間配額可以減少交換次數，所以總量變少，但每次交換仍要搬整個行程，而且會傷害回應時間（response time）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why do most mobile operating systems not swap anonymous memory to flash the way desktop systems do?',
      'zh-TW':
        '為什麼大多數行動作業系統不像桌上型系統那樣把匿名記憶體換出到快閃記憶體（flash memory）？',
    },
    options: [
      {
        en: 'Flash wears out with writes, and storage and energy are limited',
        'zh-TW': '快閃記憶體會因寫入而磨損，而且儲存空間與電力都有限',
      },
      {
        en: 'Flash is slower than a hard disk for random writes, so swapping would freeze the phone',
        'zh-TW': '快閃記憶體的隨機寫入比硬碟還慢，交換會讓手機卡住',
      },
      { en: 'Mobile CPUs have no MMU', 'zh-TW': '行動裝置的 CPU 沒有 MMU' },
      { en: 'Apps never use anonymous memory', 'zh-TW': '應用程式從不使用匿名記憶體' },
    ],
    answer: 0,
    explanation: {
      en: 'Flash has limited write endurance and the devices have small storage and tight energy budgets. They typically ask apps to free memory, terminate background apps, and drop clean pages that can be re-read from files (some use memory compression instead).',
      'zh-TW':
        '快閃記憶體的寫入壽命有限，裝置的儲存空間小、電力預算緊。它們通常要求應用程式釋放記憶體、終止背景應用程式，並丟棄可以從檔案重讀的乾淨 page（分頁）；有些則改用記憶體壓縮。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'With whole-process swapping, what happens to a process that is larger than physical memory?',
      'zh-TW': '採用整個行程交換時，比實體記憶體（physical memory）還大的行程會怎麼樣？',
    },
    options: [
      { en: 'It runs slowly', 'zh-TW': '它會執行得很慢' },
      {
        en: 'It runs normally, because swapping brings in parts as needed',
        'zh-TW': '照常執行，因為交換會按需要載入部分內容',
      },
      {
        en: 'It can never be fully resident, so it cannot run',
        'zh-TW': '它永遠無法完整常駐，所以無法執行',
      },
      { en: 'The OS splits it into two processes', 'zh-TW': '作業系統把它拆成兩個行程' },
    ],
    answer: 2,
    explanation: {
      en: 'Classic swapping requires the whole process to be in memory while it runs. Demand paging (virtual memory) removes that limit.',
      'zh-TW':
        '傳統的交換要求行程執行時整個都在記憶體中。demand paging（需求分頁，虛擬記憶體）可以消除這個限制。',
    },
  },
];

export default quiz;
