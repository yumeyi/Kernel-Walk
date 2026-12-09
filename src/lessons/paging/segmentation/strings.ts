import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.start':
      'A logical address is a pair (segment, offset). Each process has a segment table with a base and a limit per segment. Step through {n} accesses.',
    'step.start.one':
      'A logical address is a pair (segment, offset). Each process has a segment table with a base and a limit per segment. Step through 1 access.',
    'step.empty': 'No accesses to simulate: add some in the Inputs tab.',
    'step.select':
      'Process {pid} accesses segment {s}, offset {d}. First check: is the segment number below the segment-table length ({len})?',
    'step.range':
      'Segment {s} is not below the segment-table length {len} of process {pid}: the hardware raises an addressing error.',
    'step.compare':
      'Entry {s} has base {base} and limit {limit}. The offset {d} is below the limit, so the access is legal.',
    'step.limit':
      'Entry {s} has base {base} and limit {limit}. The offset {d} is not below the limit: the hardware raises an addressing error before any memory is touched.',
    'step.physical': 'Physical address = base + offset = {base} + {d} = {pa}.',
    'diagram.label':
      'Segment tables of processes A and B and a map of physical memory showing where the segments are.',
    'st.title': 'Segment table of {pid}',
    'st.len': 'length',
    'st.seg': 'Seg',
    'st.base': 'Base',
    'st.limit': 'Limit',
    'st.empty': 'no segments',
    'mem.title': 'Physical memory (0–{max})',
    'mem.rowLabel': 'Process {pid}: {list}',
    'mem.row': 'Process {pid}',
    'res.title': 'Accesses so far',
    'res.none': 'none yet',
    'res.ok': '{pid}:({s}, {d}) → {pa}',
    'res.range': '{pid}:({s}, {d}) → bad segment',
    'res.limit': '{pid}:({s}, {d}) → beyond limit',
    'in.len': 'Segments of process {pid} ({min}–{max})',
    'in.base': '{pid} segment {s} base',
    'in.limit': '{pid} segment {s} limit',
    'in.accesses': 'Accesses: process:segment:offset, e.g. A:2:53 (up to {max})',
    'in.apply': 'Apply',
    'in.clamped': 'limit used: {n} bytes (only {n} bytes fit before the end of memory)',
    'in.clamped.one': 'limit used: 1 byte (only 1 byte fits before the end of memory)',
    'preset.label': 'Example',
  },
  'zh-TW': {
    'step.start':
      '邏輯位址是一對（segment，位移）。每個行程有一張 segment table，每個 segment 記錄基底與界限。逐步執行 {n} 次存取。',
    'step.empty': '沒有要模擬的存取：請到「輸入」頁籤加入。',
    'step.select':
      '行程 {pid} 存取 segment {s}、位移 {d}。第一道檢查：segment number 是否小於 segment table 長度（{len}）？',
    'step.range':
      'segment number {s} 不小於行程 {pid} 的 segment table 長度 {len}：硬體發出位址錯誤。',
    'step.compare': '第 {s} 項的基底是 {base}、界限是 {limit}。位移 {d} 小於界限，存取合法。',
    'step.limit':
      '第 {s} 項的基底是 {base}、界限是 {limit}。位移 {d} 不小於界限：硬體在碰到任何記憶體之前就發出位址錯誤。',
    'step.physical': '實體位址 = 基底 + 位移 = {base} + {d} = {pa}。',
    'diagram.label': '行程 A 與 B 的 segment table，以及顯示各 segment 所在位置的實體記憶體圖。',
    'st.title': '{pid} 的 segment table',
    'st.len': '長度',
    'st.seg': 'Segment',
    'st.base': '基底',
    'st.limit': '界限',
    'st.empty': '沒有任何 segment',
    'mem.title': '實體記憶體（0–{max}）',
    'mem.rowLabel': '行程 {pid}：{list}',
    'mem.row': '行程 {pid}',
    'res.title': '已執行的存取',
    'res.none': '尚無',
    'res.ok': '{pid}:({s}, {d}) → {pa}',
    'res.range': '{pid}:({s}, {d}) → segment number 錯誤',
    'res.limit': '{pid}:({s}, {d}) → 超出界限',
    'in.len': '行程 {pid} 的 segment 數（{min}–{max}）',
    'in.base': '{pid} 的 segment {s} 基底',
    'in.limit': '{pid} 的 segment {s} 界限',
    'in.accesses': '存取：行程:segment:位移，例如 A:2:53（最多 {max} 筆）',
    'in.apply': '套用',
    'in.clamped': '實際界限：{n} 位元組（到記憶體結尾只剩 {n} 位元組）',
    'preset.label': '範例',
  },
});

export type StringKey = keyof (typeof strings)['en'];
