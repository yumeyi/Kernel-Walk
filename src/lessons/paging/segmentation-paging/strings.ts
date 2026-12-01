import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'scenario.label': 'Scenario',
    'scenario.segmented': 'Segment with a non-zero base',
    'scenario.flat': 'Flat model (base 0, limit 4 GB)',
    'scenario.limit-fault': 'Offset beyond the limit (#GP)',
    'scenario.page-fault': 'Missing page table entry (#PF)',
    'phase.title': 'Stages',
    'phase.selector': 'Read the selector',
    'phase.descriptor': 'Fetch the descriptor and check the limit',
    'phase.linear': 'Form the linear address',
    'phase.paging': 'Walk the page tables',
    'phase.fault': 'Fault',
    'card.logical': 'Logical address',
    'card.segment': 'Segmentation unit',
    'card.linear': 'Linear address',
    'card.paging': 'Paging unit',
    'card.physical': 'Physical address',
    'f.selector': 'selector',
    'f.offset': 'offset',
    'f.index': 'index',
    'f.table': 'TI (0 = GDT)',
    'f.rpl': 'RPL',
    'f.descriptor': 'GDT entry {index} at {addr}',
    'f.base': 'base',
    'f.limit': 'limit field',
    'f.g': 'G',
    'f.eff': 'effective limit',
    'f.dpl': 'DPL',
    'f.dir': 'directory index',
    'f.tbl': 'table index',
    'f.pageOff': 'page offset',
    'f.pde': 'directory entry at {addr} → page table in frame {frame}',
    'f.pte': 'table entry at {addr} → data frame {frame}',
    'f.pteAbsent': 'table entry at {addr}: not present',
    'f.frame': 'frame',
    'f.pending': '—',
    'f.limitFault': 'offset > effective limit → #GP',
    'stat.accesses': 'Memory accesses',
    'step.start':
      'IA-32 logical address: the 16-bit selector {sel} and the 32-bit offset {off}. Two units translate it in turn: segmentation first, then paging.',
    'step.selector':
      'Selector {sel} = index {index}, table indicator {ti} (0 = global descriptor table), requested privilege level {rpl}. The index picks a descriptor in the GDT.',
    'step.descriptor':
      'Loading the selector into a segment register makes the CPU read GDT entry {index} at {addr} (memory access #1): base {base}, limit field {limit}, granularity {g}, DPL {dpl}, present. The copy stays in the register for later accesses.',
    'step.limitOk':
      'Effective limit: granularity {g} → the limit field counts 4 KB units, so the last legal offset is {eff}. The offset {off} is not above it: allowed.',
    'step.limitFault':
      'The offset {off} is above the effective limit {eff}: the segmentation unit raises a general-protection fault (#GP). Paging is never consulted.',
    'step.linear':
      'Linear address = segment base + offset = {base} + {off} = {lin} (modulo 2³²). The segmentation unit is done.',
    'step.split':
      'The paging unit cuts the linear address {lin} into directory index {dir} (10 bits), table index {tbl} (10 bits) and page offset {off} (12 bits).',
    'step.pde':
      'Page-directory entry {dir} sits at {addr} (CR3 + index × 4; memory access #2). It is present and names the page table in frame {pt}.',
    'step.pte':
      'Page-table entry {tbl} sits at {addr} (memory access #3). It is present and names data frame {frame}.',
    'step.pteFault':
      'Page-table entry {tbl} at {addr} (memory access #3) is not present: the paging unit raises a page fault (#PF). The segmentation check had passed; the page is simply not in memory.',
    'step.physical': 'Physical address = frame {frame} × 4096 + page offset {off} = {pa}.',
    'step.access':
      'The data is read at {pa} (memory access #{n}): four reads in total, counting the segment-register load.',
  },
  'zh-TW': {
    'scenario.label': '情境',
    'scenario.segmented': '基底不為 0 的 segment',
    'scenario.flat': '平坦模型（基底 0、界限 4 GB）',
    'scenario.limit-fault': '位移超出界限（#GP）',
    'scenario.page-fault': 'Page-table entry 不存在（#PF）',
    'phase.title': '階段',
    'phase.selector': '讀取選擇子',
    'phase.descriptor': '取得描述子並檢查界限',
    'phase.linear': '形成線性位址',
    'phase.paging': '走訪 page table',
    'phase.fault': '錯誤',
    'card.logical': '邏輯位址',
    'card.segment': 'Segmentation 單元',
    'card.linear': '線性位址',
    'card.paging': 'Paging 單元',
    'card.physical': '實體位址',
    'f.selector': '選擇子',
    'f.offset': '位移',
    'f.index': '索引',
    'f.table': 'TI（0 = GDT）',
    'f.rpl': 'RPL',
    'f.descriptor': 'GDT 第 {index} 項，位於 {addr}',
    'f.base': '基底',
    'f.limit': '界限欄位',
    'f.g': 'G',
    'f.eff': '有效界限',
    'f.dpl': 'DPL',
    'f.dir': '目錄索引',
    'f.tbl': 'Page table 索引',
    'f.pageOff': 'Page 內位移',
    'f.pde': '目錄項目位於 {addr} → page table 在 frame {frame}',
    'f.pte': 'Page-table entry 位於 {addr} → 資料 frame {frame}',
    'f.pteAbsent': 'Page-table entry 位於 {addr}：不存在',
    'f.frame': 'Frame',
    'f.pending': '—',
    'f.limitFault': '位移 > 有效界限 → #GP',
    'stat.accesses': '記憶體存取次數',
    'step.start':
      'IA-32 的邏輯位址：16 位元的選擇子 {sel} 與 32 位元的位移 {off}。兩個單元依序轉換它：先 segmentation，再 paging。',
    'step.selector':
      '選擇子 {sel} = 索引 {index}、表格指示位元 {ti}（0 代表全域描述子表）、請求特權等級 {rpl}。索引用來在 GDT 中挑出一個描述子。',
    'step.descriptor':
      '把選擇子載入 segment 暫存器時，CPU 讀取 {addr} 的 GDT 第 {index} 項（第 1 次記憶體存取）：基底 {base}、界限欄位 {limit}、粒度 {g}、DPL {dpl}、存在。副本會留在暫存器中供之後的存取使用。',
    'step.limitOk':
      '有效界限：粒度為 {g}，界限欄位以 4 KB 為單位，所以最後一個合法位移是 {eff}。位移 {off} 沒有超過：允許。',
    'step.limitFault':
      '位移 {off} 超過有效界限 {eff}：segmentation 單元發出一般保護錯誤（#GP），完全不會用到 paging。',
    'step.linear':
      '線性位址 = segment 基底 + 位移 = {base} + {off} = {lin}（對 2³² 取模）。segmentation 單元的工作到此結束。',
    'step.split':
      'paging 單元把線性位址 {lin} 切成目錄索引 {dir}（10 位元）、page table 索引 {tbl}（10 位元）與 page 內位移 {off}（12 位元）。',
    'step.pde':
      'page-directory entry {dir} 位於 {addr}（CR3 + 索引 × 4；第 2 次記憶體存取）。它存在，並指向 frame {pt} 中的 page table。',
    'step.pte':
      'page-table entry {tbl} 位於 {addr}（第 3 次記憶體存取）。它存在，並指向資料所在的 frame {frame}。',
    'step.pteFault':
      '位於 {addr} 的 page-table entry {tbl}（第 3 次記憶體存取）不存在：paging 單元發出 page fault（#PF）。segmentation 檢查已經通過；只是該 page 不在記憶體中。',
    'step.physical': '實體位址 = frame {frame} × 4096 + page 內位移 {off} = {pa}。',
    'step.access':
      '在 {pa} 讀取資料（第 {n} 次記憶體存取）：包含載入 segment 暫存器，總共讀了四次。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
