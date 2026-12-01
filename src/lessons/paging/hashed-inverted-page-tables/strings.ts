import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.start.hashed':
      'Hashed page table: every process has its own hash table with {n} buckets. The machine has {frames} frames. Step through the lookups.',
    'step.start.hashed.one':
      'Hashed page table: every process has its own hash table with a single bucket. The machine has {frames} frames. Step through the lookups.',
    'step.start.inverted':
      'Inverted page table: one entry per physical frame ({frames} entries), each holding (pid, page). The table is indexed by frame, not by page.',
    'step.start.inverted-hash':
      'Inverted page table with a hash anchor table of {n} buckets: entries of one bucket are chained through the inverted table.',
    'step.start.inverted-hash.one':
      'Inverted page table with a hash anchor table of a single bucket: all entries are chained through the inverted table.',
    'step.empty': 'No page references to look up: add some in the Inputs tab.',
    'step.scan':
      'Process {pid} references page {vpn}. The table is indexed by frame, so the hardware has to search for the entry that holds (P{pid}, page {vpn}).',
    'step.hash.hashed':
      'Process {pid} references page {vpn}. Hash: {vpn} mod {B} = {b}, so bucket {b} of P{pid}’s table, chain length {n}.',
    'step.hash.inverted-hash':
      'Process {pid} references page {vpn}. Hash of (pid, page): ({vpn} + {pid}) mod {B} = bucket {b}, chain length {n}.',
    'step.miss': 'Entry {f} holds (P{spid}, page {svpn}): not the one we want, next.',
    'step.free': 'Entry {f} is a free frame: no match, next.',
    'step.missLast':
      'Entry {f} holds (P{spid}, page {svpn}): not the one we want, and it was the last entry to compare.',
    'step.freeLast': 'Entry {f} is a free frame: no match, and it was the last entry to compare.',
    'step.hit':
      'Entry {f} holds (P{pid}, page {vpn}): match after {n} comparisons. The page is in frame {f}.',
    'step.miss.hashed': 'Node {svpn}→F{f} is for page {svpn}, not {vpn}: next node.',
    'step.missLast.hashed':
      'Node {svpn}→F{f} is for page {svpn}, not {vpn}, and it was the last node of the chain.',
    'step.hit.hashed':
      'Node {vpn}→F{f} is for page {vpn}: match after {n} comparisons. The page is in frame {f}.',
    'step.hit.hashed.one':
      'Node {vpn}→F{f} is for page {vpn}: match at the first comparison. The page is in frame {f}.',
    'step.hit.one':
      'Entry {f} holds (P{pid}, page {vpn}): match at the first comparison. The page is in frame {f}.',
    'step.fault':
      // step.faultOne covers a single comparison, so k ≥ 2 here
      'No match after {k} comparisons: page {vpn} of P{pid} is not in memory — a page fault.',
    'step.faultOne':
      'The only comparison did not match: page {vpn} of P{pid} is not in memory — a page fault.',
    'step.faultEmpty':
      'The chain is empty, so nothing is compared: page {vpn} of P{pid} is not in memory — a page fault.',
    'diagram.label':
      'Physical frames with the (process, page) each one holds, the hash buckets and the entries compared so far.',
    'mode.label': 'Page table organization',
    'mode.hashed': 'Hashed',
    'mode.inverted': 'Inverted (linear search)',
    'mode.inverted-hash': 'Inverted + hash',
    'preset.label': 'Example',
    'tbl.title': 'Frames (inverted table)',
    'tbl.titleHashed': 'Physical frames',
    'tbl.frame': 'Frame',
    'tbl.owner': '(pid, page)',
    'tbl.bucket': 'Bucket',
    'tbl.free': 'free',
    'bkt.titleHashed': 'Hash table of P{pid}',
    'bkt.titleAnchor': 'Hash anchor table',
    'bkt.empty': 'empty',
    'size.line': 'Table entries needed: {n}',
    'res.title': 'Lookups so far',
    'res.none': 'none yet',
    'res.hit': 'P{pid}:{vpn} → frame {f} ({k} cmp)',
    'res.fault': 'P{pid}:{vpn} → fault ({k} cmp)',
    'm.accesses': 'Lookups',
    'm.probes': 'Comparisons',
    'm.average': 'Average comparisons',
    'm.worst': 'Worst case',
    'm.faults': 'Page faults',
    'in.buckets': 'Buckets (1–8)',
    'in.frames': 'Frames',
    'in.free': 'Frame {f} used',
    'in.pid': 'Frame {f} process',
    'in.vpn': 'Frame {f} page number',
    'in.addFrame': 'Add frame',
    'in.removeFrame': 'Remove frame',
    'in.accesses': 'References: pid:page, e.g. 1:12 or 2:0x1F (pid 1–3, up to 12)',
    'in.apply': 'Apply',
    'in.dup': 'Another frame already holds that (process, page); a page can be in one frame only.',
  },
  'zh-TW': {
    'step.start.hashed':
      'Hashed page table：每個行程有自己的雜湊表，共 {n} 個桶。機器有 {frames} 個 frame。逐步執行各次查詢。',
    'step.start.inverted':
      'Inverted page table：每個實體 frame 一個項目（共 {frames} 項），內容是（行程編號，page）。表以 frame 為索引，而不是以 page 為索引。',
    'step.start.inverted-hash':
      '附雜湊索引的 inverted page table：索引表有 {n} 個桶，同一個桶的項目透過 inverted page table 串成鏈。',
    'step.empty': '沒有要查詢的 page 參照：請到「輸入」頁籤加入。',
    'step.scan':
      '行程 {pid} 參照 page {vpn}。表是以 frame 為索引，所以硬體必須搜尋存放（P{pid}，page {vpn}）的項目。',
    'step.hash.hashed':
      '行程 {pid} 參照 page {vpn}。雜湊：{vpn} mod {B} = {b}，也就是 P{pid} 的表的第 {b} 個桶，裡面有 {n} 個節點。',
    'step.hash.inverted-hash':
      '行程 {pid} 參照 page {vpn}。（行程編號，page）的雜湊：({vpn} + {pid}) mod {B} = 第 {b} 個桶，鏈上有 {n} 個項目。',
    'step.miss': '項目 {f} 存放（P{spid}，page {svpn}）：不是要找的，下一個。',
    'step.free': '項目 {f} 是空閒 frame：不相符，下一個。',
    'step.missLast':
      '項目 {f} 存放（P{spid}，page {svpn}）：不是要找的，而且這是最後一個要比較的項目。',
    'step.freeLast': '項目 {f} 是空閒 frame：不相符，而且這是最後一個要比較的項目。',
    'step.hit': '項目 {f} 存放（P{pid}，page {vpn}）：比較 {n} 次後相符。該 page 在 frame {f}。',
    'step.miss.hashed': '節點 {svpn}→F{f} 對應的是 page {svpn}，不是 {vpn}：下一個節點。',
    'step.missLast.hashed':
      '節點 {svpn}→F{f} 對應的是 page {svpn}，不是 {vpn}，而且這是鏈上最後一個節點。',
    'step.hit.hashed':
      '節點 {vpn}→F{f} 對應的就是 page {vpn}：比較 {n} 次後相符。該 page 在 frame {f}。',
    'step.fault': '比較 {k} 次都不相符：P{pid} 的 page {vpn} 不在記憶體，發生 page fault。',
    'step.faultOne': '唯一的一次比較不相符：P{pid} 的 page {vpn} 不在記憶體，發生 page fault。',
    'step.faultEmpty':
      '鏈是空的，不需要任何比較：P{pid} 的 page {vpn} 不在記憶體，發生 page fault。',
    'diagram.label': '各實體 frame 存放的（行程，page）、雜湊桶，以及目前已比較過的項目。',
    'mode.label': 'Page table 的組織方式',
    'mode.hashed': 'Hashed page table',
    'mode.inverted': 'Inverted page table（線性搜尋）',
    'mode.inverted-hash': 'Inverted page table + 雜湊',
    'preset.label': '範例',
    'tbl.title': 'Frame（inverted page table）',
    'tbl.titleHashed': '實體 frame',
    'tbl.frame': 'Frame',
    'tbl.owner': '（行程，page）',
    'tbl.bucket': '桶',
    'tbl.free': '空閒',
    'bkt.titleHashed': 'P{pid} 的雜湊表',
    'bkt.titleAnchor': '雜湊索引表（hash anchor table）',
    'bkt.empty': '空',
    'size.line': '所需的表項目數：{n}',
    'res.title': '已完成的查詢',
    'res.none': '尚無',
    'res.hit': 'P{pid}:{vpn} → frame {f}（比較 {k} 次）',
    'res.fault': 'P{pid}:{vpn} → page fault（比較 {k} 次）',
    'm.accesses': '查詢次數',
    'm.probes': '比較次數',
    'm.average': '平均比較次數',
    'm.worst': '最差情形',
    'm.faults': 'Page fault',
    'in.buckets': '桶數（1–8）',
    'in.frames': 'Frame',
    'in.free': 'Frame {f} 使用中',
    'in.pid': 'Frame {f} 的行程',
    'in.vpn': 'Frame {f} 的 page number',
    'in.addFrame': '新增 frame',
    'in.removeFrame': '移除 frame',
    'in.accesses': '參照：行程編號:page，例如 1:12 或 2:0x1F（行程編號 1–3，最多 12 筆）',
    'in.apply': '套用',
    'in.dup': '另一個 frame 已存放相同的（行程，page）；一個 page 只能在一個 frame 中。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
