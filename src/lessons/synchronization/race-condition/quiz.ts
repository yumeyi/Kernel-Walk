import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Why can `counter++` lose an update when two threads run it?',
      'zh-TW': '為什麼兩個執行緒同時執行 `counter++` 時，可能會遺失一次更新？',
    },
    options: [
      {
        en: 'It is a load, an add and a store, and another thread can run in between',
        'zh-TW': '它是載入、加一、儲存三個步驟，中間可能有別的執行緒插進來',
      },
      {
        en: 'Each thread has its own copy of `counter`',
        'zh-TW': '每個執行緒各有一份 `counter` 的副本',
      },
      { en: 'Registers are shared between threads', 'zh-TW': '暫存器由所有執行緒共用' },
      {
        en: 'The CPU cache drops a pending store when the thread is switched out',
        'zh-TW': '執行緒被切換出去時，CPU 快取把還沒完成的 store 丟掉了',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Each thread has its own registers (they are saved and restored on a context switch), but `counter` lives in shared memory. Both threads may load the same old value, compute from it, and the last store overwrites the other’s result.',
      'zh-TW':
        '每個執行緒有自己的暫存器（context switch 時會儲存與還原），但 `counter` 在共享記憶體。兩個執行緒可能讀到同一個舊值、各自計算，最後寫入的結果就蓋掉另一個。',
    },
  },
  {
    kind: 'number',
    tryIt: { preset: 'lost-increment' },
    prompt: {
      en: 'counter starts at 7 and T1 (`counter++`) and T2 (`counter--`) each run once without a lock. What is the smallest value counter can end with?',
      'zh-TW':
        'counter 起始為 7，T1（`counter++`）與 T2（`counter--`）各執行一次，且沒有加鎖。counter 最後最小可能是多少？',
    },
    answer: 6,
    explanation: {
      en: 'Both load 7; T1 computes 8, T2 computes 6; T1 stores 8, then T2 stores 6. The largest possible value is 8 (store order reversed). Try the presets.',
      'zh-TW':
        '兩者都讀到 7；T1 算出 8、T2 算出 6；T1 先寫入 8，T2 最後寫入 6。最大可能值是 8（寫入順序相反）。可試試預設情境。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'Without the lock there are 20 possible interleavings of the 3 + 3 instructions. How many of them end with the correct value 7?',
      'zh-TW': '沒有鎖時，3 + 3 條指令共有 20 種交錯方式，其中有幾種的結果是正確的 7？',
    },
    answer: 2,
    explanation: {
      en: 'See the “All schedules” panel: only the two serial executions (all of T1 then all of T2, or the reverse) give 7; the other 18 overlap and end with 6 (9 of them) or 8 (9 of them). Which one you get depends on timing, which is why a race condition shows up only occasionally.',
      'zh-TW':
        '看「所有排程」頁籤：只有兩種「循序執行」（T1 全部做完再換 T2，或反過來）得到 7；其餘 18 種都有重疊，結果是 6（9 種）或 8（9 種）。得到哪一個取決於時機，所以競爭條件（race condition）只會偶爾出現。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'mutex' },
    prompt: {
      en: 'After both threads wrap their three instructions in lock/unlock of the same mutex, which final values are possible?',
      'zh-TW': '兩個執行緒都用同一把互斥鎖把這三條指令包在 lock/unlock 之間後，最後可能是哪些值？',
    },
    options: [
      { en: 'Only 7', 'zh-TW': '只有 7' },
      { en: '6, 7 or 8, just less often', 'zh-TW': '6、7 或 8，只是機率變低' },
      { en: 'Only 6 or 8', 'zh-TW': '只有 6 或 8' },
    ],
    answer: 0,
    explanation: {
      en: 'The critical sections can no longer overlap, so there are only two schedules: T1’s section first or T2’s first. Both give 7.',
      'zh-TW':
        '臨界區（critical section）不能再重疊，只剩兩種排程：T1 的區段先，或 T2 的先。兩種結果都是 7。',
    },
  },
];

export default quiz;
