import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'Two cache levels in front of main memory: L1 holds {c1} blocks, L2 holds {c2}, both with LRU replacement. An L1 hit costs 1 time unit, an L2 hit 4, and going to memory 100. Writes use write-back.',
    'read.l1': 'Read {block}: L1 hit (cost {cost}).',
    'read.l2':
      'Read {block}: missed in L1, found in L2 (cost {cost}); a copy is brought up into L1.',
    'read.mem':
      'Read {block}: missed in both caches, fetched from main memory (cost {cost}) into L2 and L1.',
    'write.l1':
      'Write {block}: the block is brought into L1 if needed (cost {cost}) and updated there to version {ver}. Only L1 changed — the copies below are now out of date.',
    'step.writeBack':
      'To make room, L1 evicted the dirty block {block}: its version {ver} is written back into L2, which now holds the newest copy (marked dirty there).',
    'step.writeBackMem':
      '{from} evicted the dirty block {block}, so its version {ver} is finally written back to main memory.',
    'step.stale':
      'Stale copies ({blocks}): different versions exist at different levels. A write-back cache fixes this only when the dirty block is evicted.',
    'step.done':
      'Done. Average access time {amat} units; {stale} blocks still have inconsistent copies.',
    'step.doneOne':
      'Done. Average access time {amat} units; {stale} block still has inconsistent copies.',
    'workload.label': 'Access pattern',
    'level.reg': 'Register',
    'level.l1': 'L1 cache',
    'level.l2': 'L2 cache',
    'level.l3': 'L3 cache',
    'level.dram': 'Main memory (DRAM)',
    'level.nvme': 'NVMe SSD read',
    'level.hdd': 'Hard disk (seek + rotation)',
    'level.lan': 'Network round trip, same data center',
    'level.wan': 'Network round trip, across continents',
    'scale.label': 'Show times as',
    'scale.real': 'Real time',
    'scale.human': '1 ns = 1 second',
    'unit.sec': 's',
    'unit.min': 'min',
    'unit.hour': 'hours',
    'unit.day': 'days',
    'unit.month': 'months',
    'unit.year': 'years',
    'tbl.level': 'Level',
    'tbl.time': 'Access time',
    'tbl.network': 'Network (not a storage level)',
    'ladder.note':
      'Order-of-magnitude figures for current hardware (L1/L2 SRAM caches take about 1–4 ns; older books quote slower numbers). Scaled so that an L1 hit takes one second, a hard-disk access takes months.',
    'stat.l1': 'L1 hits',
    'stat.l2': 'L2 hits',
    'stat.mem': 'Memory accesses',
    'stat.amat': 'Average access time',
    'cache.l1': 'L1',
    'cache.l2': 'L2',
    'cache.mem': 'Main memory',
    'cache.dirty': 'dirty',
    'cache.empty': 'empty',
    'access.title': 'Accesses',
    'panel.ladder': 'Latency ladder',
  },
  'zh-TW': {
    'step.init':
      '主記憶體前面有兩層快取：L1 放 {c1} 個區塊、L2 放 {c2} 個，都採 LRU 置換。L1 命中花 1 個時間單位、L2 命中花 4 個，到主記憶體則花 100 個。寫入採用 write-back。',
    'read.l1': '讀取 {block}：L1 命中（成本 {cost}）。',
    'read.l2': '讀取 {block}：L1 未命中，在 L2 找到（成本 {cost}）；副本被帶進 L1。',
    'read.mem': '讀取 {block}：兩層快取都未命中，從主記憶體取得（成本 {cost}）並放進 L2 與 L1。',
    'write.l1':
      '寫入 {block}：必要時先把區塊帶進 L1（成本 {cost}），並在那裡更新為版本 {ver}。只有 L1 改變了，下面各層的副本現在是過期的。',
    'step.writeBack':
      '為了騰出空間，L1 逐出了 dirty block {block}：它的版本 {ver} 寫回 L2，L2 現在持有最新副本（在那裡標為髒）。',
    'step.writeBackMem': '{from} 逐出了 dirty block {block}，它的版本 {ver} 終於寫回主記憶體。',
    'step.stale':
      '過期的副本：{blocks} 在不同層級有不同版本。write-back 快取要等到 dirty block 被逐出時才會修正。',
    'step.done': '完成。平均存取時間 {amat} 單位；還有 {stale} 個區塊的副本不一致。',
    'step.doneOne': '完成。平均存取時間 {amat} 單位；還有 {stale} 個區塊的副本不一致。',
    'workload.label': '存取模式',
    'level.reg': '暫存器',
    'level.l1': 'L1 快取',
    'level.l2': 'L2 快取',
    'level.l3': 'L3 快取',
    'level.dram': '主記憶體（DRAM）',
    'level.nvme': 'NVMe SSD 讀取',
    'level.hdd': '硬碟（seek + 旋轉）',
    'level.lan': '網路來回，同一個資料中心',
    'level.wan': '網路來回，跨洲',
    'scale.label': '時間顯示為',
    'scale.real': '真實時間',
    'scale.human': '1 ns = 1 秒',
    'unit.sec': '秒',
    'unit.min': '分鐘',
    'unit.hour': '小時',
    'unit.day': '天',
    'unit.month': '個月',
    'unit.year': '年',
    'tbl.level': '層級',
    'tbl.time': '存取時間',
    'tbl.network': '網路（不是儲存層級）',
    'ladder.note':
      '現代硬體的數量級數字（L1／L2 的 SRAM 快取約 1–4 ns；較舊的書上會寫較慢的數字）。依比例換算後，L1 命中要一秒，硬碟存取則要好幾個月。',
    'stat.l1': 'L1 命中',
    'stat.l2': 'L2 命中',
    'stat.mem': '記憶體存取',
    'stat.amat': '平均存取時間',
    'cache.l1': 'L1',
    'cache.l2': 'L2',
    'cache.mem': '主記憶體',
    'cache.dirty': '髒',
    'cache.empty': '空',
    'access.title': '存取序列',
    'panel.ladder': '延遲階梯',
  },
});

export type StringKey = keyof (typeof strings)['en'];
