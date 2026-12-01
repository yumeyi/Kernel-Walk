import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.startProcess':
      'Classic swapping: memory holds {ram} MB. To run, a process must be entirely in memory; if there is not enough room, other processes are moved to the backing store (swap space) and brought back when needed.',
    'step.startPage':
      'Paged swapping: memory holds {ram} MB. A process only needs the pages it is using, here its working set (about {ws}% of its size); the rest can stay on the backing store.',
    'step.noProcess': 'There is no process {p}, so this operation is ignored.',
    'step.request': 'The scheduler gives the CPU to {p}, which needs {mb} MB resident.',
    'step.tooBig':
      '{p} needs {mb} MB but memory has only {ram} MB: it can never run this way. (A paged system can, because it needs only the pages in use.)',
    'step.tooBigPage':
      '{p}’s working set alone needs {mb} MB but memory has only {ram} MB. A real system would run it with constant page traffic and almost no progress (thrashing); this model treats it as unable to run and skips it.',
    'step.evictPage':
      'Not enough free room, so the pages in memory of {v}, the least recently run process ({mb} MB), are written out to the backing store ({t} s).',
    'step.hit': '{p} is already in memory: no transfer needed.',
    'step.evict':
      'Not enough free room. The least recently run process, {v}, is swapped out: {mb} MB written to the backing store ({t} s).',
    'step.swapIn':
      '{p} is swapped in: {mb} MB read from the backing store ({t} s). In this model the CPU waits for the transfer.',
    'step.firstLoad':
      '{p} is started for the first time: {mb} MB read from its program file ({t} s).',
    'step.run': '{p} runs for one time slice of {q} s of useful work.',
    'step.done': 'Done. Compare the useful CPU time with the time spent swapping data.',
    'mode.group': 'What is swapped',
    'mode.process': 'Whole processes',
    'mode.page': 'Pages in use',
    'preset.label': 'Examples',
    'in.ram': 'Memory (MB)',
    'in.rate': 'Backing store speed (MB/s)',
    'in.sizes': 'Process sizes (MB)',
    'in.size': 'Size of {p} (MB)',
    'in.add': 'Add process',
    'in.remove': 'Remove {p}',
    'in.ops': 'Schedule (max {max}): process names in order, e.g. A, B, C, A',
    'in.apply': 'Apply',
    'mem.title': 'Memory',
    'mem.store': 'Backing store (swapped out)',
    'mem.none': 'nothing',
    'diagram.label':
      'Memory with the resident processes and the list of processes on the backing store.',
    'st.load': 'First loads',
    'st.swap': 'Time swapping data',
    'st.cpu': 'Useful CPU time',
    'st.eff': 'CPU efficiency (excluding first loads)',
    'st.moved': 'Data swapped',
    'st.transfers': 'Swap transfers',
    s: '{n} s',
    mb: '{n} MB',
  },
  'zh-TW': {
    'step.startProcess':
      '傳統的交換：記憶體有 {ram} MB。行程要執行，必須整個放在記憶體中；空間不夠時，其他行程會被搬到後備儲存區（交換空間〔swap space〕），需要時再搬回來。',
    'step.startPage':
      '以 page 為單位的交換：記憶體有 {ram} MB。行程只需要它正在使用的 page，這裡是它的工作集（約為大小的 {ws}%）；其餘可以留在後備儲存區。',
    'step.noProcess': '沒有行程 {p}，所以這次操作被忽略。',
    'step.request': '排程器把 CPU 交給 {p}，它需要 {mb} MB 常駐在記憶體中。',
    'step.tooBig':
      '{p} 需要 {mb} MB，但記憶體只有 {ram} MB：用這種方式它永遠無法執行。（paging 系統就可以，因為它只需要正在使用的 page。）',
    'step.tooBigPage':
      '{p} 光是工作集就需要 {mb} MB，但記憶體只有 {ram} MB。實際系統會讓它在不斷的 page 傳輸中幾乎無法前進，這種情形稱為 thrashing（輾轉現象）；本模型把它視為無法執行並略過。',
    'step.evictPage':
      '空閒空間不夠，所以把最久沒執行的行程 {v} 在記憶體中的 page（{mb} MB）寫出到後備儲存區（{t} 秒）。',
    'step.hit': '{p} 已經在記憶體中：不需要傳輸。',
    'step.evict':
      '空閒空間不夠。最久沒執行的行程 {v} 被換出：把 {mb} MB 寫到後備儲存區（{t} 秒）。',
    'step.swapIn':
      '{p} 被換入：從後備儲存區讀入 {mb} MB（{t} 秒）。在這個模型中，CPU 要等這次傳輸。',
    'step.firstLoad': '{p} 第一次啟動：從程式檔讀入 {mb} MB（{t} 秒）。',
    'step.run': '{p} 執行一個 {q} 秒的時間配額，做有用的工作。',
    'step.done': '結束。比較有用的 CPU 時間與交換資料所花的時間。',
    'mode.group': '交換的單位',
    'mode.process': '整個行程',
    'mode.page': '使用中的 page',
    'preset.label': '範例',
    'in.ram': '記憶體（MB）',
    'in.rate': '後備儲存區速度（MB/s）',
    'in.sizes': '行程大小（MB）',
    'in.size': '{p} 的大小（MB）',
    'in.add': '新增行程',
    'in.remove': '移除 {p}',
    'in.ops': '排程（最多 {max} 個）：依序寫行程名稱，例如 A, B, C, A',
    'in.apply': '套用',
    'mem.title': '記憶體',
    'mem.store': '後備儲存區（已換出）',
    'mem.none': '無',
    'diagram.label': '記憶體中的常駐行程，以及在後備儲存區的行程清單。',
    'st.load': '第一次載入',
    'st.swap': '交換資料的時間',
    'st.cpu': '有用的 CPU 時間',
    'st.eff': 'CPU 效率（不計第一次載入）',
    'st.moved': '交換的資料量',
    'st.transfers': '交換傳輸次數',
    s: '{n} 秒',
    mb: '{n} MB',
  },
});

export type StringKey = keyof (typeof strings)['en'];
