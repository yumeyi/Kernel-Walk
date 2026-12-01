import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'The cache holds {cache} blocks and evicts the least recently used one. A hit costs 1 time unit; a disk access the program has to wait for costs 10.',
    'step.hit': 'Read block {block}: cache hit (1 unit).',
    'step.hitPrefetched':
      'Read block {block}: hit — read-ahead had already brought it in, so the program did not wait for the disk.',
    'step.miss': 'Read block {block}: miss. The program waits for a disk read (10 units).',
    'step.missEvict':
      'Read block {block}: miss (10 units). The cache was full, so block {victim} (least recently used) was evicted.',
    'step.missEvictDirty':
      'Read block {block}: miss. The cache is full and its least recently used block {victim} is dirty, so it is first written to disk (10 units), then block {block} is read (10 units).',
    'step.readahead':
      'Sequential pattern detected after block {block}: read-ahead fetches blocks {list} in the background ({n} disk reads). The program does not wait for them.',
    'step.readahead.one':
      'Sequential pattern detected after block {block}: read-ahead fetches block {list} in the background (1 disk read). The program does not wait for it.',
    'step.readaheadEvict':
      'Sequential pattern detected after block {block}: read-ahead fetches blocks {list} in the background ({n} disk reads). To make room, the LRU evicts from the cache: {evicted}.',
    'step.readaheadEvict.one':
      'Sequential pattern detected after block {block}: read-ahead fetches block {list} in the background (1 disk read). To make room, the LRU evicts from the cache: {evicted}.',
    'step.readaheadThrash':
      'Sequential pattern detected after block {block}: read-ahead fetches blocks {list} in the background ({n} disk reads). To make room, the LRU evicts from the cache: {evicted}, including {unused}: prefetched earlier and not read yet. The window is too big for this cache (read-ahead thrashing), so those blocks will be read again.',
    'step.readaheadThrash.one':
      'Sequential pattern detected after block {block}: read-ahead fetches block {list} in the background (1 disk read). To make room, the LRU evicts from the cache: {evicted}, including {unused}: prefetched earlier and not read yet. The window is too big for this cache (read-ahead thrashing), so those blocks will be read again.',
    'step.freebehind':
      'Free-behind: block {block} was already consumed by the sequential scan, so it is dropped now instead of pushing out blocks that will be reused.',
    'step.writeSync':
      'Write block {block} synchronously: the data goes to disk before write() returns (10 units).',
    'step.writeAsync':
      'Write block {block} to the cache and mark it dirty; write() returns at once (1 unit). The disk write happens later.',
    'step.writeEvictDirty':
      'Write block {block}: the cache is full and its least recently used block {victim} is dirty, so it must be written to disk first (10 units) before block {block} is stored and marked dirty.',
    'step.writeCoalesced':
      'Write block {block} again while it is still dirty in the cache: the two updates merge into one future disk write.',
    'step.flush':
      'End of run: the dirty blocks ({dirty}) are flushed in the background. Total waiting time {time}; disk reads {reads}, disk writes {writes}.',
    'step.done': 'Done. Total waiting time {time}; disk reads {reads}, disk writes {writes}.',
    'workload.label': 'Workload',
    'workload.scan': 'Sequential scan of 24 blocks',
    'workload.hotscan': 'Hot blocks mixed with a scan',
    'workload.rewrite': 'Rewrite 6 blocks twice',
    'write.label': 'Write policy',
    'write.sync': 'Write-through (synchronous)',
    'write.async': 'Write-back (asynchronous)',
    'in.cache': 'Cache size (blocks)',
    'in.ra': 'Read-ahead window (blocks)',
    'in.fb': 'Free-behind',
    'in.preset': 'Example',
    'stat.hits': 'Hits',
    'stat.misses': 'Misses',
    'stat.reads': 'Disk reads',
    'stat.writes': 'Disk writes',
    'stat.time': 'Waiting time',
    'cache.title': 'Cache (next victim on the left)',
    'cache.empty': 'empty',
    'cache.dirty': 'dirty',
    'cache.pre': 'prefetched',
    'access.title': 'Accesses',
    'panel.compare': 'With vs without',
    'cmp.metric': 'Metric',
    'cmp.base': 'Plain cache',
    'cmp.current': 'Current settings',
    'cmp.note':
      'Plain = no read-ahead, no free-behind, synchronous writes. Time is what the program waits: hits 1, blocking disk I/O 10; background prefetch does not add waiting time, and write-back adds none unless a dirty block must be evicted first.',
    'panel.presets': 'Examples',
  },
  'zh-TW': {
    'step.init':
      '快取可放 {cache} 個區塊，並逐出最久沒用過的那一個。命中花 1 個時間單位；程式必須等待的磁碟存取花 10 個。',
    'step.hit': '讀取區塊 {block}：快取命中（1 單位）。',
    'step.hitPrefetched': '讀取區塊 {block}：命中，預讀已經把它帶進來了，所以程式不必等磁碟。',
    'step.miss': '讀取區塊 {block}：未命中。程式要等待一次磁碟讀取（10 單位）。',
    'step.missEvict':
      '讀取區塊 {block}：未命中（10 單位）。快取已滿，所以逐出了區塊 {victim}（最久沒用過）。',
    'step.missEvictDirty':
      '讀取區塊 {block}：未命中。快取已滿，而最久沒用過的區塊 {victim} 是髒的，所以要先把它寫回磁碟（10 單位），再讀入區塊 {block}（10 單位）。',
    'step.readahead':
      '在區塊 {block} 之後偵測到循序模式：預讀在背景為區塊 {list} 發出 {n} 次磁碟讀取，程式不需要等它們。',
    'step.readaheadEvict':
      '在區塊 {block} 之後偵測到循序模式：預讀在背景為區塊 {list} 發出 {n} 次磁碟讀取。為了騰出空間，LRU 逐出了區塊 {evicted}。',
    'step.readaheadThrash':
      '在區塊 {block} 之後偵測到循序模式：預讀在背景為區塊 {list} 發出 {n} 次磁碟讀取。為了騰出空間，LRU 逐出了區塊 {evicted}，其中 {unused} 是先前預讀、還沒用到的區塊。預讀視窗對這個快取太大了（readahead thrashing），這些區塊之後還得再讀一次。',
    'step.freebehind':
      '用後即丟：區塊 {block} 已被循序掃描用完，現在就丟掉，以免擠掉之後還會再用的區塊。',
    'step.writeSync': '同步寫入區塊 {block}：資料先寫到磁碟，write() 才返回（10 單位）。',
    'step.writeAsync':
      '把區塊 {block} 寫進快取並標為髒；write() 立刻返回（1 單位）。磁碟寫入稍後才發生。',
    'step.writeEvictDirty':
      '寫入區塊 {block}：快取已滿，而最久沒用過的區塊 {victim} 是髒的，必須先寫到磁碟（10 單位），區塊 {block} 才能放進快取並標為髒。',
    'step.writeCoalesced':
      '區塊 {block} 還在快取中是髒的時又被寫入：兩次更新合併成一次之後的磁碟寫入。',
    'step.flush':
      '執行結束：{dirty} 個 dirty block 在背景寫回。總等待時間 {time}；磁碟讀取 {reads} 次、磁碟寫入 {writes} 次。',
    'step.done': '完成。總等待時間 {time}；磁碟讀取 {reads} 次、磁碟寫入 {writes} 次。',
    'workload.label': '工作負載',
    'workload.scan': '循序掃描 24 個區塊',
    'workload.hotscan': '熱門區塊與掃描混合',
    'workload.rewrite': '改寫 6 個區塊兩遍',
    'write.label': '寫入策略',
    'write.sync': 'Write-through（同步）',
    'write.async': 'Write-back（非同步）',
    'in.cache': '快取大小（區塊）',
    'in.ra': '預讀視窗（區塊）',
    'in.fb': '用後即丟（free-behind）',
    'in.preset': '範例',
    'stat.hits': '命中',
    'stat.misses': '未命中',
    'stat.reads': '磁碟讀取',
    'stat.writes': '磁碟寫入',
    'stat.time': '等待時間',
    'cache.title': '快取（下一個被逐出的在最左邊）',
    'cache.empty': '空',
    'cache.dirty': '髒',
    'cache.pre': '預讀',
    'access.title': '存取序列',
    'panel.compare': '有與沒有的比較',
    'cmp.metric': '指標',
    'cmp.base': '單純的快取',
    'cmp.current': '目前的設定',
    'cmp.note':
      '單純 = 沒有預讀、沒有用後即丟、同步寫入。時間是程式實際等待的量：命中 1、會阻塞的磁碟 I/O 10；背景預讀不增加等待時間；write-back 也不會，除非必須先逐出一個 dirty block。',
    'panel.presets': '範例',
  },
});

export type StringKey = keyof (typeof strings)['en'];
