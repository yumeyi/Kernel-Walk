import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What does a valid bit of 0 in a page-table entry tell the hardware?',
      'zh-TW': 'page-table entry（頁表項目）的有效位元（valid bit）是 0，對硬體代表什麼？',
    },
    options: [
      {
        en: 'The page is illegal: the hardware kills the process without involving the OS',
        'zh-TW': '這個 page 不合法：硬體直接終止行程，不經過作業系統',
      },
      {
        en: 'It is not in memory now: trap, and let the OS decide why',
        'zh-TW': '該 page 目前不在記憶體：陷入，由作業系統判斷原因',
      },
      { en: 'The page is read-only', 'zh-TW': '該 page 是唯讀的' },
    ],
    answer: 1,
    explanation: {
      en: 'The hardware cannot tell an illegal reference from a legal page that is simply on disk. The OS looks at its own records to decide (compare the Illegal reference and Free frame scenarios).',
      'zh-TW':
        '硬體無法分辨非法參照與只是還在磁碟上的合法 page（分頁）。作業系統查看自己的記錄來判斷（比較「非法參照」與「有 free frame」兩個情境）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can the faulting instruction simply be restarted after the page is loaded?',
      'zh-TW': '為什麼 page 載入之後，導致錯誤的指令可以直接重新執行？',
    },
    options: [
      {
        en: 'The OS saves the partial result and the instruction continues where it stopped',
        'zh-TW': '作業系統保存了指令的部分結果，指令會從停下來的地方繼續執行',
      },
      {
        en: 'The CPU skips to the next instruction after loading, and the OS replays the missed access',
        'zh-TW': '載入後 CPU 跳到下一個指令，再由作業系統補做漏掉的那次存取',
      },
      {
        en: 'It has not changed any state yet, or the hardware can undo it, so a rerun is harmless',
        'zh-TW': '它尚未改變任何狀態，或硬體可以復原，所以再跑一次沒有副作用',
      },
    ],
    answer: 2,
    explanation: {
      en: 'This is why architectures must make instructions restartable. Instructions that touch several pages (such as a block move) are the hard case: the hardware must check or pre-touch all the pages, or be able to undo partial effects.',
      'zh-TW':
        '所以架構必須讓指令可以重新執行。會碰到多個 page 的指令（例如區塊搬移）是困難的情況：硬體必須事先檢查或預先觸碰所有 page，或能復原部分效果。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'Load Pure demand paging. A process starts with no pages in memory and runs the four references of the scenario. How many page faults occur in total?',
      'zh-TW':
        '載入「純 demand paging」。行程開始時記憶體中沒有任何 page，並執行該情境的四次參照。總共發生幾次 page fault（分頁錯誤）？',
    },
    answer: 3,
    tryIt: { scenario: 'pure' },
    explanation: {
      en: 'Pages 0, 3 and 5 fault the first time they are referenced; the final reference to page 0 hits. Each page costs at most one fault while it stays in memory.',
      'zh-TW':
        'page 0、3、5 在第一次被參照時發生錯誤；最後對 page 0 的參照命中。page 只要留在記憶體中，每個 page 最多只付出一次錯誤。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In the Memory full scenario the victim page is dirty. What extra work does that cost?',
      'zh-TW': '在「記憶體已滿」情境中，被選為犧牲者的 page 是被修改過的。這會多出什麼工作？',
    },
    tryIt: { scenario: 'victim' },
    options: [
      {
        en: 'A disk write to save it before its frame is reused',
        'zh-TW': '重用其 frame 之前，先把它寫入磁碟',
      },
      {
        en: 'Nothing extra: the dirty bit only matters for pages that are shared',
        'zh-TW': '沒有額外成本：修改位元只對 shared page 有意義',
      },
      { en: 'A second page fault for the victim', 'zh-TW': '犧牲者再發生一次 page fault' },
    ],
    answer: 0,
    explanation: {
      en: 'A dirty victim costs two disk transfers (write back, then read in); a clean victim only one. That is why replacement policies and the dirty bit matter for performance.',
      'zh-TW':
        '修改過的犧牲者（victim）要付出兩次磁碟傳輸（寫回、再讀入）；沒修改過的只要一次。所以置換策略與修改位元（dirty bit）對效能很重要。',
    },
  },
];

export default quiz;
