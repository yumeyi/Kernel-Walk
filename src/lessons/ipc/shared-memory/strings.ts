import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.inout':
      'A shared circular buffer of {b} slots. The producer writes at index `in` and advances it; the consumer reads at `out` and advances it; both wrap around at the end. With only these two indexes, the buffer holds at most {cap} items — see why.',
    'init.count':
      'The same buffer, but with a shared counter of items so that all {cap} slots can be used. The counter is written by BOTH processes, so real code needs synchronization (the next chapters).',
    'ok.produce': 'The producer stores item {item} in slot {slot} and moves `in` to {in}.',
    'ok.consume': 'The consumer takes item {item} from slot {slot} and moves `out` to {out}.',
    'no.fullInOut':
      'Full! If the producer wrote into the last free slot, `in` would catch up with `out`, and in == out means EMPTY — the full buffer would look empty and the items would be lost. So one slot is always left unused: a buffer of {b} slots holds at most {cap} items.',
    'no.fullCount': 'Full: all {cap} slots are in use (count = {cap}). The producer must wait.',
    'no.empty': 'Empty: there is nothing to consume (in == out). The consumer must wait.',
    'no.emptyCount': 'Empty: there is nothing to consume (count == 0). The consumer must wait.',
    'mode.label': 'Design',
    'mode.inout': 'in / out only (B − 1 items)',
    'mode.count': 'with a shared counter (B items)',
    'size.label': 'Buffer size B',
    'act.produce': 'produce',
    'act.consume': 'consume',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
    'ptr.in': 'in',
    'ptr.out': 'out',
    'stat.items': 'Items in buffer',
    'stage.buffer': 'Shared buffer slots',
    'stat.cap': 'Capacity',
    'stat.next': 'Next item',
    'consumed.title': 'Consumed so far',
    'consumed.none': '(none)',
    'order.ok': 'Items come out in the order they went in (FIFO).',
    'full.flag': 'FULL',
    'empty.flag': 'EMPTY',
    'panel.posix': 'POSIX shared memory',
    'posix.1':
      'shm_open("/name", O_CREAT|O_RDWR, 0600) creates or opens a named shared-memory object (it appears under /dev/shm on Linux).',
    'posix.2': 'ftruncate(fd, size) sets its size — a new object has size 0.',
    'posix.3':
      'mmap(NULL, size, PROT_READ|PROT_WRITE, MAP_SHARED, fd, 0) maps it into the caller’s address space. Processes that map the same object see the same bytes — the kernel is involved only in the setup.',
    'posix.4':
      'munmap() removes the mapping; shm_unlink() removes the name (the memory goes away when the last process unmaps it).',
    'posix.5':
      'After setup, communication needs NO system calls — that is what makes shared memory the fastest IPC. The price: the processes must synchronize themselves (atomics, semaphores, mutexes).',
    'posix.6':
      'System V offers shmget/shmat/shmctl for the same idea, with integer keys instead of names.',
  },
  'zh-TW': {
    'init.inout':
      '一個有 {b} 個位置的共享環狀緩衝區。生產者在索引 `in` 處寫入並往前推進；消費者在 `out` 處讀取並往前推進；兩者到了結尾就繞回開頭。只靠這兩個索引，緩衝區最多放 {cap} 個項目，看看為什麼。',
    'init.count':
      '同樣的緩衝區，但加上一個共享的項目計數器，使全部 {cap} 個位置都能用。計數器會被「兩個」行程寫入，所以真正的程式需要同步（後面幾章）。',
    'ok.produce': '生產者把項目 {item} 存進位置 {slot}，並把 `in` 移到 {in}。',
    'ok.consume': '消費者從位置 {slot} 取走項目 {item}，並把 `out` 移到 {out}。',
    'no.fullInOut':
      '滿了！如果生產者寫進最後一個空位，`in` 就會追上 `out`，而 in == out 代表「空」：滿的緩衝區看起來像是空的，項目就會遺失。所以總是留一個位置不用：{b} 個位置的緩衝區最多放 {cap} 個項目。',
    'no.fullCount': '滿了：全部 {cap} 個位置都在使用（count = {cap}）。生產者必須等待。',
    'no.empty': '空的：沒有東西可以消費（in == out）。消費者必須等待。',
    'no.emptyCount': '空的：沒有東西可以消費（count == 0）。消費者必須等待。',
    'mode.label': '設計',
    'mode.inout': '只用 in／out（B − 1 個項目）',
    'mode.count': '加共享計數器（B 個項目）',
    'size.label': '緩衝區大小 B',
    'act.produce': '生產',
    'act.consume': '消費',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後繼續。',
    'ptr.in': 'in',
    'ptr.out': 'out',
    'stat.items': '緩衝區中的項目數',
    'stage.buffer': '共享緩衝區的格子',
    'stat.cap': '容量',
    'stat.next': '下一個項目',
    'consumed.title': '目前已消費的',
    'consumed.none': '（沒有）',
    'order.ok': '項目取出的順序與放入的順序相同（FIFO）。',
    'full.flag': '滿',
    'empty.flag': '空',
    'panel.posix': 'POSIX 共享記憶體',
    'posix.1':
      'shm_open("/name", O_CREAT|O_RDWR, 0600) 建立或開啟一個具名的共享記憶體物件（在 Linux 上會出現在 /dev/shm 之下）。',
    'posix.2': 'ftruncate(fd, size) 設定它的大小；新建的物件大小為 0。',
    'posix.3':
      'mmap(NULL, size, PROT_READ|PROT_WRITE, MAP_SHARED, fd, 0) 把它映射進呼叫者的位址空間。映射同一個物件的行程看到的是同樣的位元組，核心只參與設定階段。',
    'posix.4':
      'munmap() 移除映射；shm_unlink() 移除名稱（最後一個行程解除映射後，記憶體才會消失）。',
    'posix.5':
      '設定完成之後，溝通「完全不需要系統呼叫」，這就是共享記憶體是最快的 IPC 的原因。代價是：行程必須自己同步（原子操作、號誌、互斥鎖）。',
    'posix.6': 'System V 提供 shmget／shmat／shmctl 實作同樣的想法，使用整數鍵值而不是名稱。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
