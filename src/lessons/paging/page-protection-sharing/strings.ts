import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.start':
      'Two processes, A and B, each have their own page table (256-byte pages). Step through {n} memory accesses.',
    'step.start.one':
      'Two processes, A and B, each have their own page table (256-byte pages). Step through 1 memory access.',
    'step.empty': 'No accesses to simulate: add some in the Inputs tab.',
    'step.split':
      'Process {pid} accesses address {a} with access type {op} (R read, W write, X execute): page p = {p}, offset d = {d}. The MMU uses {pid}’s page table.',
    'step.range':
      'Page {p} is not below {pid}’s page-table length register ({len}): the hardware raises an addressing error without reading any entry.',
    'step.fault': 'Entry {p} of {pid}’s page table has valid = 0: page fault.',
    'step.denied':
      'Entry {p} is valid but its permissions are {perm}: {op} is not allowed, so the hardware raises a protection fault and the OS typically kills the process (SIGSEGV on Linux).',
    'step.lookup':
      'Entry {p} is valid and its permissions {perm} allow {op}. The page lives in frame {f}.',
    'step.physical': 'Physical address = frame × page size + offset = {f} × {size} + {d} = {pa}.',
    'diagram.label':
      'Two page tables with valid bit, permission bits and frame number, and the physical frames they map to.',
    'pt.title': 'Page table of {pid}',
    'pt.ptlr': 'PTLR = {n}',
    'pt.page': 'Page',
    'pt.valid': 'Valid',
    'pt.perm': 'rwx',
    'pt.frame': 'Frame',
    'mem.title': 'Physical memory',
    'mem.free': 'free',
    'mem.frame': 'Frame {n}',
    'mem.shared': 'shared',
    'res.title': 'Accesses so far',
    'res.none': 'none yet',
    'res.ok': '{pid}:{op} {a} → {pa}',
    'res.range': '{pid}:{op} {a} → addressing error',
    'res.fault': '{pid}:{op} {a} → page fault',
    'res.denied': '{pid}:{op} {a} → protection fault',
    'in.ptlr': 'PTLR of process {pid} (0–8)',
    'in.table': 'Page table of process {pid}',
    'in.validCell': '{pid} page {p} valid',
    'in.frameCell': '{pid} page {p} frame',
    'in.permCell': '{pid} page {p} permission {bit}',
    'in.accesses': 'Accesses: process:operation:address, e.g. A:W:520 (R, W or X; up to 12)',
    'in.apply': 'Apply',
  },
  'zh-TW': {
    'step.start':
      '行程 A 與 B 各有自己的 page table（page size 256 位元組）。逐步執行 {n} 次記憶體存取。',
    'step.empty': '沒有要模擬的存取：請到「輸入」頁籤加入。',
    'step.split':
      '行程 {pid} 對位址 {a} 進行 {op} 存取（R 讀取、W 寫入、X 執行）：page number p = {p}，位移量 d = {d}。MMU 使用 {pid} 的 page table。',
    'step.range':
      'page {p} 不小於 {pid} 的 page table 長度暫存器（{len}）：硬體不必讀取任何項目就發出位址錯誤。',
    'step.fault': '{pid} page table 的第 {p} 項有效位元為 0：page fault。',
    'step.denied':
      '第 {p} 項有效，但權限只有 {perm}，不允許 {op}：硬體發出保護錯誤，作業系統通常會終止該行程（Linux 上是 SIGSEGV）。',
    'step.lookup': '第 {p} 項有效，且權限 {perm} 允許 {op}。該 page 位於 frame {f}。',
    'step.physical': '實體位址 = frame × page size + 位移量 = {f} × {size} + {d} = {pa}。',
    'diagram.label': '兩張 page table（有效位元、權限位元、frame number）與它們映射的實體 frame。',
    'pt.title': '{pid} 的 page table',
    'pt.ptlr': 'PTLR = {n}',
    'pt.page': 'Page',
    'pt.valid': '有效',
    'pt.perm': 'rwx',
    'pt.frame': 'Frame',
    'mem.title': '實體記憶體',
    'mem.free': '空閒',
    'mem.frame': 'Frame {n}',
    'mem.shared': '共享',
    'res.title': '已執行的存取',
    'res.none': '尚無',
    'res.ok': '{pid}:{op} {a} → {pa}',
    'res.range': '{pid}:{op} {a} → 位址錯誤',
    'res.fault': '{pid}:{op} {a} → page fault',
    'res.denied': '{pid}:{op} {a} → 保護錯誤',
    'in.ptlr': '行程 {pid} 的 PTLR（0–8）',
    'in.table': '行程 {pid} 的 page table',
    'in.validCell': '{pid} 的 page {p} 有效',
    'in.frameCell': '{pid} 的 page {p} 的 frame',
    'in.permCell': '{pid} 的 page {p} 權限 {bit}',
    'in.accesses': '存取：行程:操作:位址，例如 A:W:520（R、W 或 X；最多 12 筆）',
    'in.apply': '套用',
  },
});

export type StringKey = keyof (typeof strings)['en'];
