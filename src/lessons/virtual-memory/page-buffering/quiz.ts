import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'Load “Write-heavy loop”, switch to Plain demand paging and run to the end. How many time units does the process wait? (A read costs 10, a write the process waits for costs 10.)',
      'zh-TW':
        '載入「大量寫入的迴圈」，切換成「單純的 demand paging」並執行到最後。行程總共等待多少時間單位？（讀取花 10，行程要等的寫入也花 10。）',
    },
    answer: 200,
    explanation: {
      en: '12 hard faults × 10 for the read, plus 8 synchronous write-backs of dirty victims × 10 = 200. With the free-frame pool the 8 writes are done in the background and the wait drops to 120.',
      'zh-TW':
        '12 次 hard page fault（硬性分頁錯誤）× 10（讀取），加上 8 次要等待的 dirty victim（髒犧牲者）寫回（write-back） × 10 = 200。使用 free-frame pool 時，這 8 次寫入改在背景進行，等待時間（waiting time）降為 120。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is a soft fault in the free-frame pool?',
      'zh-TW': '在 free-frame pool 中，什麼是 soft page fault（軟性分頁錯誤）？',
    },
    options: [
      {
        en: 'A page fault that the MMU repairs by itself from the free list, without the OS running at all',
        'zh-TW': 'MMU 自己從空閒串列修好的 page fault，完全不需要作業系統介入',
      },
      {
        en: 'A page fault on a page that has never been loaded and must be zero-filled',
        'zh-TW': '對從未載入過、必須先填零的 page 所發生的 page fault',
      },
      {
        en: 'A fault on a page whose frame is on the free list and still holds it: no disk read',
        'zh-TW': '對某個 page 發生的錯誤，它的 frame 在空閒串列上且仍存放著它：不必讀磁碟',
      },
    ],
    answer: 2,
    explanation: {
      en: 'It is still a page fault (the OS runs) but needs no disk I/O. Run “Soft faults” in pool mode and watch the free frames that still hold a page.',
      'zh-TW':
        '它仍然是 page fault（作業系統會執行），但不需要磁碟 I/O。在池模式下執行「Soft page fault」範例，觀察仍存放著 page（分頁）的 free frame。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'With LRU (least recently used) replacement and no prepaging, what does the free-frame pool change?',
      'zh-TW':
        '使用 LRU（least recently used，最近最少使用）置換且不使用 prepaging 時，free-frame pool 會改變什麼？',
    },
    options: [
      {
        en: 'How long a fault waits for a free frame and for a write-back',
        'zh-TW': 'page fault 等待 free frame 與寫回的時間',
      },
      {
        en: 'The number of hard page faults, because evicted pages can always be reclaimed from the pool',
        'zh-TW': 'hard page fault 的次數，因為被逐出的 page 總能從池中取回',
      },
      { en: 'The number of pages read from disk in total', 'zh-TW': '從磁碟讀入的 page 總數' },
    ],
    answer: 0,
    explanation: {
      en: 'The daemon evicts in LRU order and the free list is reused oldest first, so the pool holds exactly the pages that plain LRU would hold on the same frames: same hard faults, same reads. What changes is the waiting: a frame is ready and dirty pages are already cleaned.',
      'zh-TW':
        '常駐程式（daemon）依 LRU 順序置換，空閒串列也是最舊的先被重用，所以池保留的 page 正好就是同樣 frame 數的單純 LRU 會保留的：hard page fault 與讀取次數相同。改變的是等待：frame（頁框）已經準備好，已修改的 page 也已經清理。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does prepaging hurt on random access?',
      'zh-TW': '為什麼 prepaging（預先分頁）在隨機存取時反而有害？',
    },
    options: [
      {
        en: 'It turns off the free-frame pool while reading ahead, so every fault must wait for a write-back',
        'zh-TW': '預先讀取時會關閉 free-frame pool，所以每次錯誤都得等寫回完成',
      },
      {
        en: 'The pages read ahead are not the ones needed next: extra I/O for nothing',
        'zh-TW': '提前讀入的 page 不是下一個需要的：白白多出的 I/O',
      },
      {
        en: 'It marks every page it reads as modified, so each must be written back',
        'zh-TW': '它把讀入的每個 page 都標為已修改，所以都得寫回',
      },
    ],
    answer: 1,
    explanation: {
      en: 'Compare the Sequential and Random examples in the comparison tab: the same read-ahead saves most of the waiting on a scan and adds waiting, with nothing useful read, on random references.',
      'zh-TW':
        '在「比較」頁籤中對照「循序」與「隨機」兩個範例：同樣的提前讀取，在掃描時省下大部分等待，在隨機參照時卻增加等待，而且沒有讀到有用的東西。',
    },
  },
];

export default quiz;
