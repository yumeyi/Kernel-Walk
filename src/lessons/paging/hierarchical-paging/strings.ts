import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'scenario.label': 'Scenario',
    'scenario.two-level': '32-bit, two levels (10+10+12)',
    'scenario.four-level': 'x86-64, four levels',
    'scenario.five-level': 'x86-64, five levels (LA57)',
    'scenario.huge': '2 MB huge page',
    'scenario.fault': 'Missing entry (page fault)',
    'phase.title': 'Stages',
    'phase.split': 'Split the address',
    'phase.walk': 'Walk the tables',
    'phase.combine': 'Add the offset',
    'phase.access': 'Access the data',
    'phase.fault': 'Page fault',
    'va.title': 'Virtual address',
    'va.bits': '{bits} bits',
    'va.offset': 'offset',
    'walk.title': 'Tables visited',
    'walk.empty': 'No table has been read yet.',
    'row.table': 'table at',
    'row.entry': 'entry at',
    'row.frame': 'holds frame',
    'row.unread': 'reading…',
    'row.absent': 'not present',
    'svg.frame': 'frame {f}',
    'svg.bits': '{n} bits',
    'svg.bits.one': '1 bit',
    'svg.plusOffset': '+ offset',
    'svg.skipped': 'skipped',
    'svg.fault': '#PF: page fault',
    // a note after the frame number, brackets included (zh full-width)
    'row.leaf': ' (data frame)',
    'row.pointer': ' (next table)',
    'stat.accesses': 'Memory accesses',
    'stat.pa': 'Physical address',
    'stat.none': '—',
    split:
      'The {vaBits}-bit virtual address {va} is cut into {n} table indexes and a {offsetBits}-bit offset ({pageSize} pages). The indexes are used one per level, from the top; the offset is added only at the very end.',
    'split.huge':
      'The {vaBits}-bit virtual address {va} is first cut like any other: {n} table indexes and a {offsetBits}-bit offset ({pageSize} pages). Until it reads an entry, the MMU cannot know that this region is mapped by a 2 MB page.',
    'walk.index':
      'Level {step} of {levels}: index {index} selects an entry in the {name} table at physical address {table}. The entry is at {entryAddr}. This is memory access #{n}.',
    'walk.next':
      'The {name} entry is present and holds the frame of the {next} table. That frame becomes the table base for the next level.',
    'walk.frame':
      'The last-level {name} entry is present and holds the number of the data frame: {frame}.',
    'walk.huge':
      'The {name} entry has the page-size (PS) bit set, so it is a leaf: it maps a 2 MB page directly (frame number {frame} in 4 KB units). The walk stops one level early: the PT index merges into the offset, which grows to 21 bits.',
    fault:
      'The {name} entry’s present bit is 0, so the walk cannot continue and the CPU raises a page fault after {n} memory accesses. No lower-level tables exist for this part of the address space — that is exactly the memory a hierarchical table saves.',
    'fault.one':
      'The {name} entry’s present bit is 0, so the walk cannot continue and the CPU raises a page fault after 1 memory access. No lower-level tables exist for this part of the address space — that is exactly the memory a hierarchical table saves.',
    combine: 'Page base {base} + offset {offset} = physical address {pa}.',
    access:
      'The requested data is read: memory access #{n}. The translation needed {walks} extra accesses first, which is why the TLB caches the finished translation so the next access to this page needs none.',
  },
  'zh-TW': {
    'scenario.label': '情境',
    'scenario.two-level': '32 位元，兩層（10+10+12）',
    'scenario.four-level': 'x86-64，四層',
    'scenario.five-level': 'x86-64，五層（LA57）',
    'scenario.huge': '2 MB huge page',
    'scenario.fault': '項目不存在（page fault）',
    'phase.title': '階段',
    'phase.split': '切分位址',
    'phase.walk': '走訪各層 page table',
    'phase.combine': '加上位移量',
    'phase.access': '存取資料',
    'phase.fault': 'Page fault',
    'va.title': '虛擬位址',
    'va.bits': '{bits} 位元',
    'va.offset': '位移量',
    'walk.title': '走訪過的 page table',
    'walk.empty': '還沒有讀取任何 page table。',
    'row.table': 'Page table 位於',
    'row.entry': '項目位於',
    'row.frame': '內容為 frame',
    'row.unread': '讀取中…',
    'row.absent': '不存在',
    'svg.frame': 'frame {f}',
    'svg.bits': '{n} 位元',
    'svg.plusOffset': '+ 位移量',
    'svg.skipped': '略過',
    'svg.fault': '#PF：page fault',
    'row.leaf': '（資料 frame）',
    'row.pointer': '（下一層 page table）',
    'stat.accesses': '記憶體存取次數',
    'stat.pa': '實體位址',
    'stat.none': '—',
    split:
      '{vaBits} 位元的虛擬位址 {va} 被切成 {n} 個 page table 索引與 {offsetBits} 位元的位移量（{pageSize} page）。索引由最上層開始，每一層用一個；位移量要到最後才會用到。',
    'split.huge':
      '{vaBits} 位元的虛擬位址 {va} 一開始和一般位址一樣切分：{n} 個 page table 索引與 {offsetBits} 位元的位移量（{pageSize} page）。在讀到項目之前，MMU 無從得知這一區是用 2 MB 的 page 映射的。',
    'walk.index':
      '第 {step} 層（共 {levels} 層）：索引 {index} 選出位於實體位址 {table} 的 {name} 表中的一個項目，該項目位於 {entryAddr}。這是第 {n} 次記憶體存取。',
    'walk.next':
      '{name} 的項目存在，內容是 {next} 表所在的 frame；它成為下一層的 page table 基底。',
    'walk.frame': '最後一層 {name} 的項目存在，內容是資料所在的 frame number：{frame}。',
    'walk.huge':
      '{name} 的項目設定了 page size（PS）位元，所以它是葉節點：直接映射一個 2 MB 的 page（frame number {frame}，以 4 KB 為單位）。走訪提早一層結束：PT 索引併入位移量，位移量增加為 21 位元。',
    fault:
      '{name} 項目的存在位元為 0，走訪無法繼續，CPU 在 {n} 次記憶體存取後引發 page fault。這段位址空間底下根本沒有更低層的 page table，這正是 hierarchical page table 省下來的記憶體。',
    combine: 'page 基底 {base} ＋ 位移量 {offset} ＝ 實體位址 {pa}。',
    access:
      '讀取所要求的資料：第 {n} 次記憶體存取。在這之前轉譯就用掉 {walks} 次額外存取，所以 TLB 會快取完成的轉譯，下次存取同一個 page 就不必再走訪。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
