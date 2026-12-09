import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.startPlain':
      '{frames} frames, all empty. A fault needs a frame, and if none is free a dirty victim must be written out first while the process waits. Prepaging depth (pages read ahead): {n}.',
    'step.startPool':
      '{frames} frames, all empty. A fault needs a frame; here a background daemon keeps a free-frame pool of size {pool} so the process rarely waits for one. Prepaging depth (pages read ahead): {n}.',
    'step.startPoolNone':
      '{frames} frames, all empty. The free-pool target is 0, so the background daemon never runs: this behaves like plain demand paging, and a fault with no free frame waits for a dirty victim to be written out. Prepaging depth (pages read ahead): {n}.',
    'step.empty': 'No references: add some in the Inputs tab.',
    'step.hit': 'Reference {i}: page {p} is resident in frame {f}: hit.',
    'step.hitPrefetched':
      'Reference {i}: page {p} is resident in frame {f}, and it was brought in by prepaging: the read-ahead paid off.',
    'step.reclaim':
      'Reference {i}: page {p} is not resident, but frame {f} on the free list still holds it. The frame is taken back: a soft fault, no disk read, no waiting.',
    'step.fault': 'Reference {i}: page {p} is neither resident nor on the free list: a hard fault.',
    'step.allocFree': 'Frame {f} is empty and can be used at once.',
    'step.allocFreeOld':
      'Frame {f} is on the free list (it still held page {v}; page {v}’s copy on disk is current). That page can no longer be rescued by a soft fault and will need a disk read next time. The frame can be used at once: the process does not wait for any write-back.',
    'step.syncWrite':
      'No frame is free, so the LRU page {v} in frame {f} is the victim, and it is dirty: it must be written to disk first, and the process waits for the write.',
    'step.allocVictim': 'Frame {f} (page {v}) is released for the new page.',
    'step.read': 'Page {p} is read from disk into frame {f}; the process waits for the read.',
    'step.prefetch':
      'Prepaging: page {p} is read into frame {f} together with the previous one. Same seek, so only the transfer is added.',
    'step.prefetchOld':
      'Prepaging: page {p} is read into frame {f}, taken from the free list (it still held page {v}, which can no longer be rescued by a soft fault). Same seek, so only the transfer is added.',
    'step.prefetchOldWasted':
      'Prepaging: page {p} is read into frame {f}, taken from the free list. That frame held page {v}, which was itself read ahead and never used: a wasted prefetch. Same seek, so only the transfer is added.',
    'step.prefetchStop':
      'No empty or free frame is left, and read-ahead never evicts a page: page {q} is not read ahead.',
    'step.daemonDirty':
      'Page daemon: the pool is below its target, so it takes LRU page {v} (frame {f}). The page is dirty and is written to disk in the background, then the frame goes to the free list, still holding the page.',
    'step.daemonClean':
      'Page daemon: the pool is below its target, so it takes LRU page {v} (frame {f}). The page is clean, so the frame goes to the free list at once, still holding the page.',
    'step.done':
      'Done. Hard faults: {faults}; soft faults: {soft}; time units spent waiting: {wait}.',
    'diagram.label':
      'Physical frames: resident pages, free frames that still hold a page, and empty frames.',
    'mode.label': 'Mode',
    'mode.plain': 'Plain demand paging',
    'mode.pool': 'Free-frame pool',
    'preset.label': 'Example',
    'fr.title': 'Frames',
    'fr.frame': 'Frame {n}',
    'fr.empty': 'empty',
    'fr.freeCount': 'Free frames (empty or still holding a page): {n}',
    'fr.freePool': 'Free frames: {n}, pool target: {p}',
    'fr.low': 'below target: the daemon will refill',
    'fr.free': 'free, holds page {p}',
    'fr.page': 'page {p}',
    'fr.dirty': 'dirty',
    'fr.prefetched': 'prefetched',
    'm.hard': 'Hard faults',
    'm.soft': 'Soft faults',
    'm.reads': 'Disk reads',
    'm.writes': 'Disk writes',
    'm.sync': 'Waited-for / all writes',
    'm.wait': 'Waiting time',
    'm.used': 'Useful prefetches',
    'm.wasted': 'Wasted prefetches',
    'm.pending': 'Prefetched, not yet used',
    'cmp.config': 'Configuration',
    'panel.compare': 'Compare',
    'cmp.title': 'The same references under four configurations',
    'cmp.plain': 'Plain',
    'cmp.pool': 'Pool',
    'cmp.prefetch': 'Prepaging',
    'cmp.both': 'Pool + prepaging',
    'cmp.poolN': 'pool {n}',
    'cmp.prefetchN': 'read ahead {n}',
    'in.refs': 'Reference string (page numbers; a trailing w marks a write; up to {max})',
    'in.apply': 'Apply',
    'in.truncated': 'Only the first {max} references are used.',
    'in.rejected': 'Ignored (pages are whole numbers 0–{max}, optionally followed by w): {list}',
    'in.frames': 'Frames ({min}–{max})',
    'in.pool': 'Free-pool target (0 – frames − 1)',
    'in.prefetch': 'Pages read ahead (0–{max})',
  },
  'zh-TW': {
    'step.startPlain':
      '{frames} 個 frame，全部是空的。page fault 需要一個 frame，如果沒有空閒的，就得先把已修改的犧牲者寫出去，行程要等這次寫入。prepaging 則提前讀入 {n} 個 page。',
    'step.startPool':
      '{frames} 個 frame，全部是空的。page fault 需要一個 frame；這裡由背景常駐程式（daemon）保持 {pool} 個 frame 空閒，行程很少需要等待。prepaging 則提前讀入 {n} 個 page。',
    'step.startPoolNone':
      '{frames} 個 frame，全部是空的。空閒池的目標大小是 0，所以背景常駐程式從不執行：行為等同單純的 demand paging，沒有 free frame 時，page fault 要等已修改的犧牲者寫出去。prepaging 則提前讀入 {n} 個 page。',
    'step.empty': '沒有任何參照：請到「輸入」頁籤加入。',
    'step.hit': '第 {i} 次參照：page {p} 在 frame {f} 中：命中。',
    'step.hitPrefetched':
      '第 {i} 次參照：page {p} 在 frame {f} 中，而且它是 prepaging 載入的：提前讀取有了回報。',
    'step.reclaim':
      '第 {i} 次參照：page {p} 不在已使用的 frame 中，但空閒串列上的 frame {f} 還存放著它。把這個 frame 拿回來：soft page fault，不用讀磁碟，也不用等待。',
    'step.fault': '第 {i} 次參照：page {p} 既不在記憶體中，也不在空閒串列上：hard page fault。',
    'step.allocFree': 'frame {f} 是空的，可以立刻使用。',
    'step.allocFreeOld':
      'frame {f} 在空閒串列上（它原本存放 page {v}，page {v} 在磁碟上的副本是最新的）。該 page 以後不能再靠 soft page fault 救回，下次要讀磁碟。frame 可以立刻使用：行程不必等待任何寫回。',
    'step.syncWrite':
      '沒有 free frame，所以 frame {f} 中最久未使用的 page {v} 成為犧牲者，而且它被修改過：必須先寫到磁碟，行程要等這次寫入。',
    'step.allocVictim': 'frame {f}（page {v}）被釋放給新的 page。',
    'step.read': 'page {p} 從磁碟讀入 frame {f}；行程要等這次讀取。',
    'step.prefetch':
      'prepaging：page {p} 與前一個 page 一起讀入 frame {f}。seek 只有一次，所以只增加傳輸時間。',
    'step.prefetchOld':
      'prepaging：page {p} 讀入從空閒串列拿來的 frame {f}（它原本存放 page {v}，該 page 以後不能再靠 soft page fault 救回）。seek 只有一次，所以只增加傳輸時間。',
    'step.prefetchOldWasted':
      'prepaging：page {p} 讀入從空閒串列拿來的 frame {f}。這個 frame 原本存放 page {v}，它本身也是預先讀入卻從未用到：這次預讀白費了。seek 只有一次，所以只增加傳輸時間。',
    'step.prefetchStop': '已經沒有空的或空閒的 frame，而預讀從不逐出 page：page {q} 不預先讀入。',
    'step.daemonDirty':
      'page 常駐程式：池低於目標，所以它拿走最久未使用的 page {v}（frame {f}）。該 page 被修改過，於背景寫回磁碟，然後 frame 進入空閒串列，仍然保留著該 page。',
    'step.daemonClean':
      'page 常駐程式：池低於目標，所以它拿走最久未使用的 page {v}（frame {f}）。該 page 沒被修改過，frame 直接進入空閒串列，仍然保留著該 page。',
    'step.done':
      '完成：{faults} 次 hard page fault、{soft} 次 soft page fault，等待時間共 {wait} 個單位。',
    'diagram.label': '各個 frame：使用中的 page、仍存放著 page 的 free frame，以及空的 frame。',
    'mode.label': '模式',
    'mode.plain': '單純的 demand paging',
    'mode.pool': 'Free-frame pool',
    'preset.label': '範例',
    'fr.title': 'Frame',
    'fr.frame': 'Frame {n}',
    'fr.empty': '空',
    'fr.freeCount': 'free frame（空的，或仍存放著 page）：{n}',
    'fr.freePool': 'free frame：{n}，池的目標：{p}',
    'fr.low': '低於目標：常駐程式會補充',
    'fr.free': '空閒，存放 page {p}',
    'fr.page': 'page {p}',
    'fr.dirty': '已修改',
    'fr.prefetched': '預先載入',
    'm.hard': 'Hard page fault',
    'm.soft': 'Soft page fault',
    'm.reads': '磁碟讀取',
    'm.writes': '磁碟寫入',
    'm.sync': '等待過的寫入／全部寫入',
    'm.wait': '等待時間',
    'm.used': '有用的預先載入',
    'm.wasted': '白費的預先載入',
    'm.pending': '已預先載入、尚未使用',
    'cmp.config': '組態',
    'panel.compare': '比較',
    'cmp.title': '同樣的參照在四種組態下的結果',
    'cmp.plain': '單純',
    'cmp.pool': '池',
    'cmp.prefetch': 'Prepaging',
    'cmp.both': '池 + prepaging',
    'cmp.poolN': '池 {n}',
    'cmp.prefetchN': '提前讀取 {n}',
    'in.refs': '參照字串（page number；後面加 w 代表寫入；最多 {max} 個）',
    'in.apply': '套用',
    'in.truncated': '只使用前 {max} 個參照。',
    'in.rejected': '已忽略（page number 須為 0–{max} 的整數，可在後面加 w 表示寫入）：{list}',
    'in.frames': 'Frame 數（{min}–{max}）',
    'in.pool': '空閒池的目標大小（0 到 frame 數 − 1）',
    'in.prefetch': '提前讀取的 page 數（0–{max}）',
  },
});

export type StringKey = keyof (typeof strings)['en'];
