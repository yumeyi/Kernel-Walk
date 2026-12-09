import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'buddy.start':
      'A {total} KB region is one free block. The smallest block is {min} KB (a page). Requests are rounded up to a power of two; larger blocks are split in halves (“buddies”) when needed.',
    'buddy.done': 'No more operations.',
    'buddy.request':
      '{id} asks for {kb} KB. Rounded up to a power of two, it needs a block of {size} KB.',
    'buddy.tooBig':
      '{id} asks for {kb} KB, more than the whole {max} KB region: the request fails.',
    'buddy.noBlock':
      'No free block of {size} KB or larger exists, so the request for {id} fails even if the free memory is scattered over smaller pieces (external fragmentation).',
    'buddy.full':
      'Only {free} KB is free in total, less than the {size} KB block {id} needs: memory is simply used up.',
    'buddy.ignoreAlloc': '{id} is already allocated, so this request is ignored.',
    'buddy.split':
      'Split the {size} KB block at {a} KB into two {half} KB buddies, at {a} KB and {b} KB. Both go to the free list of {half} KB blocks.',
    'buddy.allocated':
      '{id} gets the {size} KB block at {addr} KB. {waste} KB of it is unused (internal fragmentation).',
    'buddy.ignoreFree': '{id} is not allocated, so this free is ignored.',
    'buddy.release': '{id} frees its {size} KB block at {addr} KB. Is its buddy free too?',
    'buddy.merge':
      'The buddy of the {size} KB block at {a} KB is the one at {b} KB (address XOR size), and it is free: they coalesce into one {big} KB block.',
    'buddy.merged': 'No further merge is possible: the result is a free {size} KB block.',
    'buddy.whole':
      'The whole {size} KB region is free again as a single block; there is nothing larger to merge into.',
    'buddy.noMerge':
      'The buddy of this {size} KB block (at {buddy} KB) is not entirely free, so the block stays as it is on the {size} KB free list.',
    'slab.start':
      'A cache for one object type. A slab is one page holding {slots} objects. The cache starts with no slab; pages come from the page allocator only when needed.',
    'slab.done': 'No more operations.',
    'slab.request': 'The kernel needs a new object “{id}”. It looks for a partial slab first.',
    'slab.fromPartial':
      'Slab {n} is partial: “{id}” takes its free slot {slot}. No page allocation, and the object’s memory is already set up.',
    'slab.fromEmpty':
      'No partial slab, but slab {n} is empty and still cached: “{id}” takes slot {slot} there, without asking the page allocator.',
    'slab.grow':
      'No partial or empty slab exists: the cache grows by taking a new page from the page allocator and cutting it into {slots} slots (slab {n}).',
    'slab.fromNew': '“{id}” takes slot {slot} of the new slab {n}.',
    'slab.noMemory':
      'The cache already has {max} slabs and may not grow further, so the allocation fails (the kernel would reclaim memory or return an error).',
    'slab.ignoreNew': 'An object “{id}” already exists, so this request is ignored.',
    'slab.free':
      'Object “{id}” is returned to slab {n}: its slot becomes free again. The memory stays reserved for the next object of this type.',
    'slab.freeEmpty':
      'Object “{id}” is returned to slab {n}, which is now empty. It is kept in the cache so the next allocation is fast; only a reap returns it.',
    'slab.ignoreDel': 'There is no object “{id}”, so this free is ignored.',
    'slab.reap': 'Memory pressure: {n} empty slabs are given back to the page allocator.',
    'slab.reap.one': 'Memory pressure: 1 empty slab is given back to the page allocator.',
    'slab.reapNone': 'Reap: no empty slab exists, so nothing is returned.',
    'mode.group': 'Allocator',
    'mode.buddy': 'Buddy system',
    'mode.slab': 'Slab cache',
    'preset.label': 'Examples',
    'in.opsBuddy': 'Operations (max {max}): alloc A 9 · alloc B 45 · free A',
    'in.opsSlab': 'Operations (max {max}): new a · del a · reap',
    'in.apply': 'Apply',
    'diagram.buddy': 'The 256 KB region drawn as blocks, with the free lists below.',
    'diagram.slab': 'Slabs of the cache, each a page of object slots.',
    'buddy.map': 'Memory map',
    'buddy.inUse': 'In use',
    'buddy.inUseItem': '{id} ({size} KB at {addr} KB)',
    'buddy.free': 'free',
    'buddy.freeLists': 'Free lists',
    'buddy.listEmpty': '—',
    'buddy.used': 'In use',
    'buddy.requested': 'Requested',
    'buddy.internal': 'Internal fragmentation',
    'buddy.largest': 'Largest free block',
    'buddy.external': 'External fragmentation',
    'buddy.splits': 'Splits / merges',
    'buddy.blockLabel': '{label}: {size} KB at {addr} KB',
    'slab.slab': 'Slab {n}',
    'slab.kind.full': 'full',
    'slab.kind.partial': 'partial',
    'slab.kind.empty': 'empty',
    'slab.freeSlot': 'free',
    'slab.none': 'No slab yet.',
    'slab.objects': 'Objects',
    'slab.util': 'Utilization',
    'slab.counts': 'Full / partial / empty',
    'slab.grows': 'Pages taken / returned',
    'unit.kb': '{n} KB',
  },
  'zh-TW': {
    'buddy.start':
      '{total} KB 的區域一開始是一個空閒區塊，最小區塊是 {min} KB（一頁）。請求會被向上取整成 2 的冪次；需要時，較大的區塊會被切成兩半（互為「夥伴」）。',
    'buddy.done': '沒有更多操作了。',
    'buddy.request': '{id} 要求 {kb} KB，向上取整成 2 的冪次：需要一個 {size} KB 的區塊。',
    'buddy.tooBig': '{id} 要求 {kb} KB，超過整個 {max} KB 區域：請求失敗。',
    'buddy.noBlock':
      '已經沒有 {size} KB 或更大的空閒區塊，所以 {id} 的請求失敗，即使空閒記憶體分散在較小的碎片中也一樣（外部碎片）。',
    'buddy.full': '總共只剩 {free} KB 空閒，比 {id} 需要的 {size} KB 區塊還少：記憶體已經用完。',
    'buddy.ignoreAlloc': '{id} 已經配置過了，所以這次請求被忽略。',
    'buddy.split':
      '把位於 {a} KB 的 {size} KB 區塊切成兩個 {half} KB 的夥伴，分別位於 {a} KB 與 {b} KB，兩者都放進 {half} KB 區塊的空閒串列。',
    'buddy.allocated':
      '{id} 得到位於 {addr} KB 的 {size} KB 區塊，其中 {waste} KB 沒有用到（內部碎片）。',
    'buddy.ignoreFree': '{id} 並未配置，所以這次釋放被忽略。',
    'buddy.release': '{id} 釋放位於 {addr} KB 的 {size} KB 區塊。它的夥伴也是空閒的嗎？',
    'buddy.merge':
      '位於 {a} KB 的 {size} KB 區塊，其夥伴是位於 {b} KB 的那一塊（位址 XOR 大小），而且它是空閒的：兩者合併成一個 {big} KB 的區塊。',
    'buddy.merged': '無法再繼續合併：結果是一個空閒的 {size} KB 區塊。',
    'buddy.whole': '整個 {size} KB 區域又成為單一的空閒區塊，沒有更大的區塊可以合併了。',
    'buddy.noMerge':
      '這個 {size} KB 區塊的夥伴（位於 {buddy} KB）並未完全空閒，所以區塊維持原狀，留在 {size} KB 的空閒串列中。',
    'slab.start':
      '這是一種物件型別的快取。一個 slab 是一頁，可放 {slots} 個物件。快取一開始沒有任何 slab；只有需要時才向 page 配置器取得 page。',
    'slab.done': '沒有更多操作了。',
    'slab.request': '核心需要一個新物件「{id}」，先找部分填滿（partial）的 slab。',
    'slab.fromPartial':
      'slab {n} 是部分填滿的：「{id}」使用它的空閒槽 {slot}。不用配置 page，物件的記憶體也已經初始化好。',
    'slab.fromEmpty':
      '沒有部分填滿的 slab，但 slab {n} 是空的且仍留在快取中：「{id}」使用它的槽 {slot}，不必向 page 配置器要記憶體。',
    'slab.grow':
      '沒有部分填滿或空的 slab：快取向 page 配置器取得一個新 page 並切成 {slots} 個槽（slab {n}）而成長。',
    'slab.fromNew': '「{id}」使用新 slab {n} 的槽 {slot}。',
    'slab.noMemory':
      '快取已有 {max} 個 slab，不能再成長，所以配置失敗（核心會回收記憶體或回傳錯誤）。',
    'slab.ignoreNew': '物件「{id}」已經存在，所以這次請求被忽略。',
    'slab.free':
      '物件「{id}」歸還給 slab {n}：它的槽再次變成空閒。記憶體仍保留給下一個同型別的物件。',
    'slab.freeEmpty':
      '物件「{id}」歸還給 slab {n}，此 slab 現在是空的。它會留在快取中讓下一次配置很快完成；只有 reap 才會把它還出去。',
    'slab.ignoreDel': '沒有物件「{id}」，所以這次釋放被忽略。',
    'slab.reap': '記憶體壓力：{n} 個空的 slab 被還給 page 配置器。',
    'slab.reapNone': 'Reap：沒有空的 slab，所以沒有東西歸還。',
    'mode.group': '配置器',
    'mode.buddy': '夥伴系統',
    'mode.slab': 'Slab 快取',
    'preset.label': '範例',
    'in.opsBuddy': '操作（最多 {max} 個）：alloc A 9 · alloc B 45 · free A',
    'in.opsSlab': '操作（最多 {max} 個）：new a · del a · reap',
    'in.apply': '套用',
    'diagram.buddy': '以區塊畫出的 256 KB 區域，下方是各大小的空閒串列。',
    'diagram.slab': '快取中的各個 slab，每個 slab 是一頁的物件槽。',
    'buddy.map': '記憶體配置圖',
    'buddy.inUse': '使用中',
    'buddy.inUseItem': '{id}（{size} KB，位於 {addr} KB）',
    'buddy.free': '空閒',
    'buddy.freeLists': '空閒串列',
    'buddy.listEmpty': '—',
    'buddy.used': '使用中',
    'buddy.requested': '實際請求',
    'buddy.internal': '內部碎片',
    'buddy.largest': '最大空閒區塊',
    'buddy.external': '外部碎片',
    'buddy.splits': '分割／合併次數',
    'buddy.blockLabel': '{label}：{size} KB，位於 {addr} KB',
    'slab.slab': 'Slab {n}',
    'slab.kind.full': '滿',
    'slab.kind.partial': '部分',
    'slab.kind.empty': '空',
    'slab.freeSlot': '空閒',
    'slab.none': '還沒有任何 slab。',
    'slab.objects': '物件數',
    'slab.util': '使用率',
    'slab.counts': '滿／部分／空',
    'slab.grows': '取得／歸還的頁數',
    'unit.kb': '{n} KB',
  },
});

export type StringKey = keyof (typeof strings)['en'];
