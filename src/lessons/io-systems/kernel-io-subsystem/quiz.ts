import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What is the fundamental difference between a buffer and a cache in the kernel I/O subsystem?',
      'zh-TW': '在核心 I/O 子系統中，「緩衝區（buffer）」與「快取（cache）」最根本的差異是什麼？',
    },
    options: [
      {
        en: 'A buffer may hold the only copy of data in transit; a cache holds a copy of data kept elsewhere',
        'zh-TW': '緩衝區可能存著傳輸中資料的唯一副本；快取存的是別處已有資料的副本',
      },
      {
        en: 'A buffer holds data being written; a cache holds data being read',
        'zh-TW': '緩衝區存放要寫出的資料；快取存放要讀入的資料',
      },
      {
        en: 'A buffer is managed by the device controller, a cache by the kernel',
        'zh-TW': '緩衝區由裝置控制器管理，快取則由核心管理',
      },
      {
        en: 'A buffer is freed after each transfer, while a cache keeps every block until the next reboot',
        'zh-TW': '緩衝區在每次傳輸後就釋放，快取則把每個區塊保留到下次重新開機',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Because a buffer may hold the sole copy of data in flight, discarding it drops data. A clean cache entry duplicates backing storage and can always be evicted and re-read later.',
      'zh-TW':
        '緩衝區常暫存著傳輸中唯一的資料，丟棄會導致資料遺失；而乾淨的快取只是後端儲存裝置的副本，必要時可隨時汰換並重新讀取。',
    },
  },
  {
    kind: 'number',
    unit: 'ms',
    prompt: {
      en: 'In the “Copy-heavy stream” preset (5 blocks; per block 6 ms device read, 3 ms copy and 3 ms processing), how many milliseconds does double buffering need for all 5 blocks?',
      'zh-TW':
        '在「高複製成本」範例（5 個區塊；每個區塊裝置讀取 6 ms、複製 3 ms、處理 3 ms）中，雙重緩衝（double buffering）完成全部 5 個區塊共需幾毫秒？',
    },
    answer: 36,
    explanation: {
      en: 'Double buffering fills Buf B while Buf A is copied and processed, and each buffer is free again before its next read, so the device reads the 5 blocks back to back (`5 × 6 = 30` ms); only the last block’s copy and processing remain: `30 + 3 + 3 = 36 ms` (versus `45 ms` unbuffered and `48 ms` single-buffered).',
      'zh-TW':
        '雙重緩衝在複製與處理 Buf A 時同時填充 Buf B，而且每個緩衝區在下一次讀取前就空出來，所以裝置可以連續讀完 5 塊（`5 × 6 = 30` ms），之後只剩最後一塊的複製與處理：`30 + 3 + 3 = 36 ms`（無緩衝為 `45 ms`，單重緩衝反而因等待單槽位拉長到 `48 ms`）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why do operating systems use spooling for shared printers instead of letting processes acquire exclusive printer locks directly?',
      'zh-TW':
        '為什麼作業系統要對共用的印表機採用 spooling（多工緩衝），而不是讓行程直接鎖定印表機？',
    },
    options: [
      {
        en: 'The printer can then accept several jobs at once and interleave their pages efficiently',
        'zh-TW': '印表機因此能同時接收多份工作，並有效率地交錯列印各頁', // term-ok: 各頁 is a quantifier
      },
      {
        en: 'Spooling keeps each job in RAM until the printer is free, which is faster than any lock',
        'zh-TW': 'Spooling 把每份工作留在 RAM 直到印表機空閒，比任何鎖都快',
      },
      {
        en: 'Each job goes to its own disk file, so callers resume at once and a daemon prints jobs one by one',
        'zh-TW': '每份工作先寫進自己的磁碟檔案，呼叫者立刻繼續，再由常駐程式逐一列印',
      },
      {
        en: 'A lock would need the printer’s driver to run in user space, which no kernel allows',
        'zh-TW': '用鎖就得讓印表機驅動程式在使用者空間執行，而沒有核心允許這樣',
      },
    ],
    answer: 2,
    explanation: {
      en: 'Without spooling, processes block for minutes waiting on a slow device—or worse, mix lines together. Spooling decouples fast process generation from slow sequential device output.',
      'zh-TW':
        '若無 spooling，行程必須長時間阻塞（block）等待慢速印表機，否則輸出會混雜在一起；spooling 成功將快速的行程輸出與慢速循序裝置解耦。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A driver allows at most 2 retries, and a block read fails 3 times in a row. How many device attempts are made before the kernel returns `-1` (`errno = EIO`)?',
      'zh-TW':
        '驅動程式最多重試 2 次，而某次讀取區塊連續失敗 3 次。核心回傳 `-1`（`errno = EIO`）之前，總共嘗試讀取裝置幾次？',
    },
    answer: 3,
    explanation: {
      en: '1 initial attempt + 2 retries = `3` total device attempts. Since all 3 fail, retries are exhausted and the kernel logs the sense error and returns `-1` with `errno = EIO`.',
      'zh-TW':
        '1 次初始嘗試加上 2 次重試共計 `3` 次裝置讀取；由於 3 次全部失敗且已無重試額度，核心記錄錯誤並回傳 `-1` 與 `errno = EIO`。',
    },
  },
];

export default quiz;
