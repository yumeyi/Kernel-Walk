import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'seq.init':
      'Sequential access: record {k} of {n} (records per block: {b}). The file position starts at the beginning and can only move forward, so every block before the target has to be read.',
    'seq.read': 'Read block {cur} (read #{reads}). The target record lives in block {blk}.',
    'seq.found': 'Block {blk} holds record {k}. Block reads in total: {reads}.',
    'dir.init':
      'Direct access: record {k} of {n} (records per block: {b}). Fixed-size records mean the position can be computed — no need to look at the others.',
    'dir.compute':
      'Offset = (k − 1) × record size, which is block {blk}, slot {off} inside it (slots count from 0). lseek()/pread() jumps straight there.',
    'dir.read': 'Read block {blk}: one block read.',
    'dir.found': 'Found record {k} with {reads} block read.',
    'idx.init':
      'Indexed access: the index file is sorted by key and holds {e} entries per block (index blocks: {ib}). We binary-search the index, then read exactly one data block.',
    'idx.hit':
      'Read index block {cur} (read #{reads}): its key range contains record {k}, and the entry points at data block {blk}.',
    'idx.left':
      'Read index block {cur} (read #{reads}): the key is smaller than this block’s range — search the lower half.',
    'idx.right':
      'Read index block {cur} (read #{reads}): the key is larger than this block’s range — search the upper half.',
    'idx.data': 'Follow the index entry: read data block {blk} (read #{reads}).',
    'idx.found': 'Found record {k} with {reads} block reads (index + data).',
    'method.label': 'Access method',
    'method.sequential': 'Sequential',
    'method.direct': 'Direct',
    'method.indexed': 'Indexed',
    'blocks.data': 'Data blocks ({n})',
    'blocks.index': 'Index blocks ({n})',
    'legend.read': 'already read',
    'legend.current': 'being read',
    'legend.target': 'holds the record',
    'in.n': 'Records in file',
    'in.b': 'Records per block',
    'in.k': 'Record wanted',
    'in.method': 'Method',
    'panel.compare': 'Cost comparison',
    'cmp.method': 'Method',
    'cmp.reads': 'Block reads',
    'cmp.note':
      'Direct access needs fixed-size records; indexed access adds the index (extra space, extra updates when records change) but also works for lookups by key.',
    'preset.label': 'Example',
  },
  'zh-TW': {
    'seq.init':
      '循序存取：共 {n} 筆記錄，要第 {k} 筆，每個區塊 {b} 筆。檔案位置從開頭開始、只能往前移動，所以目標之前的每個區塊都必須讀過。',
    'seq.read': '讀取區塊 {cur}（第 {reads} 次讀取）。目標記錄在區塊 {blk}。',
    'seq.found': '區塊 {blk} 含有第 {k} 筆記錄。總共 {reads} 次區塊讀取。',
    'dir.init':
      '直接存取：共 {n} 筆記錄，要第 {k} 筆，每個區塊 {b} 筆。記錄長度固定，所以位置可以直接算出來，不必看其他記錄。',
    'dir.compute':
      '位移量 = (k − 1) × 記錄長度，落在區塊 {blk} 的位置 {off}（位置從 0 起算）。lseek()／pread() 直接跳到那裡。',
    'dir.read': '讀取區塊 {blk}：一次區塊讀取。',
    'dir.found': '只用 {reads} 次區塊讀取就找到第 {k} 筆記錄。',
    'idx.init':
      '索引存取：索引檔有 {ib} 個區塊，每個區塊 {e} 個項目，依鍵值排序。先對索引做二分搜尋，再剛好讀一個資料區塊。',
    'idx.hit':
      '讀取索引區塊 {cur}（第 {reads} 次讀取）：它的鍵值範圍包含第 {k} 筆，項目指向資料區塊 {blk}。',
    'idx.left':
      '讀取索引區塊 {cur}（第 {reads} 次讀取）：鍵值比這個區塊的範圍小，往較小的一半搜尋。',
    'idx.right':
      '讀取索引區塊 {cur}（第 {reads} 次讀取）：鍵值比這個區塊的範圍大，往較大的一半搜尋。',
    'idx.data': '依索引項目讀取資料區塊 {blk}（第 {reads} 次讀取）。',
    'idx.found': '用 {reads} 次區塊讀取（索引 + 資料）找到第 {k} 筆記錄。',
    'method.label': '存取方法',
    'method.sequential': '循序',
    'method.direct': '直接',
    'method.indexed': '索引',
    'blocks.data': '資料區塊（{n}）',
    'blocks.index': '索引區塊（{n}）',
    'legend.read': '已讀過',
    'legend.current': '正在讀',
    'legend.target': '含有目標記錄',
    'in.n': '檔案中的記錄數',
    'in.b': '每個區塊的記錄數',
    'in.k': '要找第幾筆',
    'in.method': '方法',
    'panel.compare': '成本比較',
    'cmp.method': '方法',
    'cmp.reads': '區塊讀取次數',
    'cmp.note':
      '直接存取要求記錄長度固定；索引存取多了索引（額外的空間，記錄變動時還要更新索引），但也能用鍵值查詢。',
    'preset.label': '範例',
  },
});

export type StringKey = keyof (typeof strings)['en'];
