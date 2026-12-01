import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.start':
      'A small SSD: {blocks} flash blocks of {ppb} pages = {physical} physical pages, exposing {logical} logical pages (the extra pages are over-provisioning). A page can be programmed only once after its block was erased; erasing works on a whole block.',
    'step.done': 'No more operations.',
    'step.writeNew':
      'The host writes logical page {lpn}, which currently has no data (never written, or trimmed).',
    'step.writeOver':
      'The host overwrites logical page {lpn}. Flash cannot overwrite in place: the old copy (physical page {old}) is marked invalid and the data goes to a new page.',
    'step.newBlock':
      'The write block is full. The flash translation layer (FTL) opens erased block {b} (erase count so far: {e}) for new writes.',
    'step.gcStart':
      'Only one erased block is left, so garbage collection runs. Greedy choice: block {v} has the fewest valid pages ({valid} valid, {dead} invalid). Its valid data is copied into block {b}.',
    'step.gcLevel':
      'Garbage collection with wear leveling: erase counts have drifted apart, so the least-worn block {v} (pages: {valid} valid, {dead} invalid) is recycled instead of the block with the most garbage. Its data is copied into the more-worn block {b}.',
    'step.gcLevelSame':
      'Garbage collection with wear leveling: erase counts have drifted apart, so the least-worn block is recycled. That is block {v}, which also has the fewest valid pages ({valid} valid, {dead} invalid). Its data is copied into block {b}.',
    'step.gcCopy':
      'Copy: logical page {lpn} moves from physical page {from} to {to}. This is an extra flash write that the host never asked for (write amplification).',
    'step.erase':
      'Block {v} is erased as a whole. Its erase count is now {n}. Every block can be erased only a limited number of times (from about a thousand or fewer for QLC, four bits per cell, to about 100,000 for SLC, one bit per cell).',
    'step.program':
      'Logical page {lpn} is programmed into physical page {p} (block {b}) and the map now points there.',
    'step.trim':
      'TRIM: the host tells the SSD that logical page {lpn} is no longer used. Physical page {p} becomes invalid without ever being copied.',
    'step.trimNone': 'Logical page {lpn} holds no data, so TRIM does nothing.',
    'step.read':
      'Read logical page {lpn}: the map says physical page {p}. Reads are fast and cause no wear.',
    'step.readNone':
      'Logical page {lpn} has never been written (or was trimmed): there is nothing to read.',
    'wear.group': 'Wear leveling',
    'wear.on': 'On',
    'wear.off': 'Off',
    'preset.label': 'Examples',
    'in.ops': 'Operations (max {max}): w3 = write logical page 3, r3 = read, t3 = TRIM',
    'in.apply': 'Apply',
    'blocks.title': 'Flash blocks',
    'block.label': 'Block {b}',
    'block.erased': 'erased {n}×',
    'block.active': 'write block',
    'block.victim': 'GC victim',
    'page.free': 'free',
    'page.valid': 'valid',
    'page.invalid': 'invalid',
    'page.label': 'Physical page {p}: {state}',
    'page.labelLpn': 'Physical page {p}: {state}, logical page {lpn}',
    'legend.free': 'free (erased)',
    'legend.valid': 'valid',
    'legend.invalid': 'invalid (garbage)',
    'legend.victim': 'red border: GC victim',
    'legend.focus': 'outline: page involved in this step',
    'map.title': 'Mapping table (logical → physical)',
    'map.none': '—',
    'st.host': 'Host writes',
    'st.programs': 'Flash page writes',
    'st.wa': 'Write amplification',
    'st.erases': 'Block erases',
    'st.spread': 'Erase count spread',
    'diagram.label':
      'Four flash blocks with four pages each, colored by state, and the mapping table.',
    'mark.gc': 'GC',
    'mark.erase': 'Erase',
  },
  'zh-TW': {
    'step.start':
      '一顆小 SSD：{blocks} 個快閃記憶體區塊，每塊 {ppb} 頁，共 {physical} 個實體頁，對外提供 {logical} 個邏輯頁（多出來的是預留空間）。區塊抹除後，每一頁只能被寫入一次；抹除是以整個區塊為單位。',
    'step.done': '沒有更多操作了。',
    'step.writeNew': '主機寫入邏輯頁 {lpn}；這個邏輯頁目前沒有資料（從未寫過，或已被 TRIM）。',
    'step.writeOver':
      '主機覆寫邏輯頁 {lpn}。快閃記憶體不能原地覆寫：舊的副本（實體頁 {old}）被標為無效，資料寫到新的一頁。',
    'step.newBlock':
      '寫入區塊滿了。快閃記憶體轉譯層（FTL）開啟已抹除的區塊 {b}（目前已被抹除 {e} 次）來接收新的寫入。',
    'step.gcStart':
      '只剩一個已抹除的區塊，所以執行垃圾回收。貪婪式的選擇：區塊 {v} 的有效頁最少（{valid} 個有效、{dead} 個無效），它的有效頁被複製到區塊 {b}。',
    'step.gcLevel':
      '搭配損耗平均的垃圾回收：各區塊的抹除次數差距拉大了，所以回收的是損耗最少的區塊 {v}（{valid} 個有效、{dead} 個無效頁），而不是垃圾最多的區塊。它的資料被複製到損耗較多的區塊 {b}。',
    'step.gcLevelSame':
      '搭配損耗平均的垃圾回收：各區塊的抹除次數差距拉大了，所以回收損耗最少的區塊，也就是區塊 {v}；它剛好也是有效頁最少的區塊（{valid} 個有效、{dead} 個無效頁）。它的資料被複製到區塊 {b}。',
    'step.gcCopy':
      '複製：邏輯頁 {lpn} 從實體頁 {from} 搬到 {to}。這是主機從沒要求過的額外快閃寫入（寫入放大）。',
    'step.erase':
      '區塊 {v} 被整塊抹除，抹除次數變成 {n}。每個區塊能被抹除的次數有限：依記憶體單元類型，從 QLC（每個單元存 4 位元）的約一千次或更少，到 SLC（每個單元存 1 位元）的約十萬次。',
    'step.program': '邏輯頁 {lpn} 被寫入實體頁 {p}（區塊 {b}），映射表改指向那裡。',
    'step.trim':
      'TRIM：主機告訴 SSD 邏輯頁 {lpn} 已不再使用。實體頁 {p} 變成無效，而且從頭到尾沒有被複製。',
    'step.trimNone': '邏輯頁 {lpn} 沒有資料，所以 TRIM 不做任何事。',
    'step.read': '讀取邏輯頁 {lpn}：映射表指向實體頁 {p}。讀取很快，而且不會造成損耗。',
    'step.readNone': '邏輯頁 {lpn} 從未被寫入（或已被 TRIM）：沒有東西可讀。',
    'wear.group': '損耗平均',
    'wear.on': '開',
    'wear.off': '關',
    'preset.label': '範例',
    'in.ops': '操作（最多 {max} 個）：w3 = 寫入邏輯頁 3，r3 = 讀取，t3 = TRIM',
    'in.apply': '套用',
    'blocks.title': '快閃記憶體區塊',
    'block.label': '區塊 {b}',
    'block.erased': '已抹除 {n} 次',
    'block.active': '寫入區塊',
    'block.victim': '回收對象',
    'page.free': '空閒',
    'page.valid': '有效',
    'page.invalid': '無效',
    'page.label': '實體頁 {p}：{state}',
    'page.labelLpn': '實體頁 {p}：{state}，邏輯頁 {lpn}',
    'legend.free': '空閒（已抹除）',
    'legend.valid': '有效',
    'legend.invalid': '無效（垃圾）',
    'legend.victim': '紅框：回收對象',
    'legend.focus': '外框：這一步涉及的頁',
    'map.title': '映射表（邏輯 → 實體）',
    'map.none': '—',
    'st.host': '主機寫入次數',
    'st.programs': '快閃記憶體頁寫入次數',
    'st.wa': '寫入放大倍率',
    'st.erases': '區塊抹除次數',
    'st.spread': '抹除次數的差距',
    'diagram.label': '四個快閃記憶體區塊，每塊四頁，依狀態著色，以及映射表。',
    'mark.gc': '垃圾回收',
    'mark.erase': '抹除',
  },
});

export type StringKey = keyof (typeof strings)['en'];
