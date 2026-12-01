import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'bitvector.init':
      'Bit vector: one bit per block (1 = used). Blocks needed: {n}; free on disk: {free}. We scan the map one byte (8 blocks) at a time, skipping full bytes.',
    'bitvector.scan': 'Byte {byte}: every bit is set, nothing free here — skip it.',
    'bitvector.take': 'Byte {byte}: allocate {n} free blocks found here: {blocks}.',
    'bitvector.take.one': 'Byte {byte}: allocate the 1 free block found here: {blocks}.',
    'linked.init':
      'Linked free list: each free block stores the number of the next free block. Blocks needed: {n}; free on disk: {free}. The head pointer is in memory.',
    'linked.take':
      'Take block {block} from the head; read it to learn the next free block ({next}). One disk read per block.',
    'linked.takeLast':
      'Take block {block} from the head; reading it shows it was the last free block (no next pointer). One disk read per block.',
    'grouping.init':
      'Grouping: free blocks form groups of {g}. The first block of each group stores the addresses of the other free blocks of its group plus the address of the next group. Blocks needed: {n}.',
    'grouping.take': 'Read group block {index} (one disk read): it yields {n} blocks: {blocks}.',
    'grouping.take.one': 'Read group block {index} (one disk read): it yields 1 block: {blocks}.',
    'counting.init':
      'Counting: the free space is kept as (first block, run length) pairs; runs here: {runs}. Blocks needed: {n}.',
    'counting.take':
      'Run starting at block {start} has {n} free blocks; use {used} of them with a single entry.',
    'counting.take.one':
      'Run starting at block {start} has 1 free block; use it with a single entry.',
    'step.done': 'Allocated {n} blocks at a cost of {cost}.',
    'step.done.one': 'Allocated 1 block at a cost of {cost}.',
    'step.fail':
      'Allocated only {got} of the {n} requested: the disk is full. Cost so far: {cost}. (A real file system would refuse the request with ENOSPC instead of allocating part of it.)',
    'method.label': 'Free-space structure',
    'method.bitvector': 'Bit vector',
    'method.linked': 'Linked list',
    'method.grouping': 'Grouping',
    'method.counting': 'Counting',
    'unit.bitvector': 'bytes scanned',
    'unit.linked': 'free blocks read',
    'unit.grouping': 'group blocks read',
    'unit.counting': 'run entries examined',
    'disk.title': 'Disk (64 blocks)',
    'disk.used': 'used',
    'disk.free': 'free',
    'disk.taken': 'allocated now',
    'rep.bitvector': 'Bit vector',
    'rep.linked': 'Free list',
    'rep.grouping': 'Groups',
    'rep.counting': 'Runs (start, length)',
    'stat.cost': 'Cost',
    'in.preset': 'Example',
    'in.n': 'Blocks to allocate',
    'panel.compare': 'Cost comparison',
    'panel.size': 'Bitmap size',
    'cmp.method': 'Structure',
    'cmp.cost': 'Cost for this request',
    'size.disk': 'Disk size',
    'size.block': 'Block size',
    'size.blocks': 'Blocks',
    'size.bitmap': 'Bitmap size',
    'size.note':
      'One bit per block: bitmap bytes = blocks ÷ 8. It is small (0.003% of the disk at 4 KiB blocks) and can often be cached entirely in memory, but scanning a big one still costs time.',
    'cmp.note':
      'Mind the units: the bit vector’s cost is bytes of the map scanned in memory, the linked list and grouping count disk block reads, and counting counts entries examined. The bit vector is simple and makes it easy to find contiguous space, but needs the whole map (or the part being scanned) in memory. A linked list wastes no extra space but reads a block per allocation. Grouping and counting cut the reads; counting shines when free space is contiguous (it is also what extent-based file systems use).',
  },
  'zh-TW': {
    'bitvector.init':
      '位元向量：每個區塊一個位元（1 = 已使用）。我們需要 {n} 個區塊；磁碟上有 {free} 個空閒。每次掃描一個位元組（8 個區塊），遇到全滿的位元組就跳過。',
    'bitvector.scan': '位元組 {byte}：所有位元都已設定，這裡沒有空閒，跳過。',
    'bitvector.take': '位元組 {byte}：配置在這裡找到的 {n} 個空閒區塊：{blocks}。',
    'linked.init':
      '鏈結空閒串列：每個空閒區塊存放下一個空閒區塊的編號。我們需要 {n} 個區塊；磁碟上有 {free} 個空閒。串列的頭指標放在記憶體中。',
    'linked.take':
      '從頭取出區塊 {block}；要讀取它才知道下一個空閒區塊（{next}）。每個區塊一次磁碟讀取。',
    'linked.takeLast':
      '從頭取出區塊 {block}；讀取後發現它是最後一個空閒區塊（沒有下一個指標）。每個區塊一次磁碟讀取。',
    'grouping.init':
      '分組：空閒區塊每 {g} 個一組。每組的第一個區塊存放同組其他空閒區塊的位址，外加下一組的位址。我們需要 {n} 個區塊。',
    'grouping.take': '讀取群組區塊 {index}（一次磁碟讀取）：取得 {n} 個區塊：{blocks}。',
    'counting.init':
      '計數：空閒空間以（第一個區塊，連續長度）成對保存，這裡有 {runs} 段。我們需要 {n} 個區塊。',
    'counting.take':
      '從區塊 {start} 開始的一段有 {n} 個空閒區塊；只用一筆項目就取用其中 {used} 個。',
    'step.done': '配置了 {n} 個區塊，成本為 {cost}。',
    'step.fail':
      '需要 {n} 個區塊，只配置到 {got} 個：磁碟已滿。目前成本：{cost}。（真實的檔案系統會直接以 ENOSPC 拒絕，而不是只配置一部分。）',
    'method.label': '空閒空間結構',
    'method.bitvector': '位元向量',
    'method.linked': '鏈結串列',
    'method.grouping': '分組',
    'method.counting': '計數',
    'unit.bitvector': '掃描的位元組數',
    'unit.linked': '讀取的空閒區塊數',
    'unit.grouping': '讀取的群組區塊數',
    'unit.counting': '檢查的連續段項目數',
    'disk.title': '磁碟（64 個區塊）',
    'disk.used': '已使用',
    'disk.free': '空閒',
    'disk.taken': '這次配置的',
    'rep.bitvector': '位元向量',
    'rep.linked': '空閒串列',
    'rep.grouping': '群組',
    'rep.counting': '連續段（起點，長度）',
    'stat.cost': '成本',
    'in.preset': '範例',
    'in.n': '要配置的區塊數',
    'panel.compare': '成本比較',
    'panel.size': 'Bitmap 大小',
    'cmp.method': '結構',
    'cmp.cost': '這次要求的成本',
    'size.disk': '磁碟大小',
    'size.block': '區塊大小',
    'size.blocks': '區塊數',
    'size.bitmap': 'Bitmap 大小',
    'size.note':
      '每個區塊一個位元：bitmap 位元組數 = 區塊數 ÷ 8。它很小（區塊 4 KiB 時只占磁碟的 0.003%），通常能整個放進記憶體，但掃描大的 bitmap 仍然要花時間。',
    'cmp.note':
      '注意單位：位元向量的成本是在記憶體中掃描的 bitmap 位元組數，鏈結串列與分組是磁碟區塊的讀取次數，計數則是檢查的項目數。位元向量簡單，也很容易找出連續空間，但需要把整張圖（或正在掃描的部分）放在記憶體中。鏈結串列不浪費額外空間，但每次配置都要讀一個區塊。分組與計數減少讀取；空閒空間連續時計數特別有利（以 extent 為基礎的檔案系統也用它）。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
