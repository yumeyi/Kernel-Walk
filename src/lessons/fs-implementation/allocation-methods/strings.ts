import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'n.init': 'An empty disk of {blocks} blocks. Create, grow, delete and read files.',
    'n.exists': 'File {name} already exists. Nothing changes.',
    'n.noFile': 'There is no file {name}. Nothing changes.',
    'n.badBlock': 'File {name} has {n} blocks; there is no block {block}. Nothing changes.',
    'n.badBlock.one': 'File {name} has 1 block; there is no block {block}. Nothing changes.',
    'n.createContiguous':
      'File {name} (length {size}) is created in the first free run, starting at block {start}. The directory stores only (start, length).',
    'n.createExtent':
      'File {name} (length {size}) is created as {n} extents: the directory stores one (start, length) pair per extent.',
    'n.createExtent.one':
      'File {name} (length {size}) is created as 1 extent: the directory stores one (start, length) pair for it.',
    'n.createLinked':
      'File {name} (length {size}) takes the first free blocks (pieces on disk: {fragments}); every block stores the number of the next one.',
    'n.createFat':
      'File {name} (length {size}) takes the first free blocks (pieces on disk: {fragments}); the chain is recorded in the FAT.',
    'n.createIndexed':
      'File {name} (length {size}) gets the index block {index} that lists its data blocks.',
    'n.delete': 'File {name} is deleted: its blocks ({size}) become free.',
    'n.extendInPlace':
      'File {name} grows by {n} blocks right behind its last block: nothing moves.',
    'n.extendInPlace.one':
      'File {name} grows by 1 block right behind its last block: nothing moves.',
    'n.extendMove':
      'There are not {n} free blocks right behind {name}, so the whole file (length {copied}) is copied to a new run at block {start} and grown by {n}.',
    'n.extendMove.one':
      'There is no free block right behind {name}, so the whole file (length {copied}) is copied to a new run at block {start} and grown by 1.',
    'n.extend':
      'File {name} grows by {n} blocks taken from free space; pieces on disk now: {fragments}.',
    'n.extend.one':
      'File {name} grows by 1 block taken from free space; pieces on disk now: {fragments}.',
    'n.failFull':
      'Not enough space for {name}: it needs {size}, free space is {free} (in blocks). Nothing changes.',
    'n.failFullIndexed':
      'Not enough space for {name}: it needs {total} blocks ({size} data + 1 index), free space is {free}. Nothing changes.',
    'n.failFragmented':
      'File {name} needs {size} contiguous blocks. {free} blocks are free, but no run is long enough: external fragmentation.',
    'n.failIndex':
      'File {name} would need {size} data blocks, but one index block holds only {cap} pointers.',
    'n.failGrow':
      'File {name} cannot grow by {n}: no free run of {size} blocks exists to move it to.',
    'n.failLimit': 'File {name} would exceed the {max}-block limit of this demo.',
    'n.readContiguous':
      'Read block {k} of {name}: start + {k} is computed directly, so 1 disk access (block {block}).',
    'n.readExtent':
      'Read block {k} of {name}: the extent list (in memory) gives the address, so 1 disk access (block {block}).',
    'n.readLinkedFirst':
      'Read block 0 of {name}: it is the first block, which the directory points at, so 1 disk access (block {block}).',
    'n.readLinked':
      'Read block {k} of {name}: blocks 0 … {k} must be read one after another to follow the pointers: {accesses} disk accesses.',
    'n.readFat':
      'Read block {k} of {name}: the chain is followed in the in-memory FAT (hops: {k}, no I/O), then 1 disk access (block {block}).',
    'n.readIndexed':
      'Read block {k} of {name}: the index block, then the data block {block}: 2 disk accesses.',
    'method.label': 'Allocation method',
    'method.contiguous': 'Contiguous',
    'method.extent': 'Extent',
    'method.linked': 'Linked',
    'method.fat': 'FAT',
    'method.indexed': 'Indexed',
    'disk.label': 'Disk of {n} blocks. Colors show the owning file; hatched blocks are free.',
    'disk.index': 'index',
    'disk.fat': 'FAT',
    'disk.other': 'other',
    'disk.read': 'read #{n}',
    'files.title': 'Directory',
    'files.none': 'no files',
    'files.contiguous': 'start {start}, length {length}',
    'files.extent': '{n} extents: {list}',
    'files.extent.one': '1 extent: {list}',
    'files.linked': 'first {first}, last {last}',
    'files.fat': 'first {first}, FAT chain length {length}',
    'files.indexed': 'index block {index}, {n} pointers',
    'files.indexed.one': 'index block {index}, 1 pointer',
    'ctl.create': 'Create {name}',
    'ctl.noName': 'No free name (A–Z)',
    'ctl.size': 'Size (blocks)',
    'ctl.file': 'File',
    'ctl.delete': 'Delete',
    'ctl.extend': 'Grow by',
    'ctl.extendBtn': 'Grow',
    'ctl.read': 'Read block',
    'ctl.readBtn': 'Read',
    'ctl.undo': 'Undo',
    'ctl.clear': 'Clear',
    'm.free': 'Free blocks',
    'm.largest': 'Longest free run',
    'm.meta': 'Metadata blocks',
    'm.frag': 'Files in several pieces',
    'm.access': 'Disk accesses of the last read',
    'm.hops': 'Pointer hops in memory',
    'panel.compare': 'Compare',
    'cmp.method': 'Method',
    'cmp.free': 'Free',
    'cmp.run': 'Longest run',
    'cmp.meta': 'Metadata',
    'cmp.files': 'Files',
    'cmp.note':
      'The operations up to the current step, replayed under every method. Files that could not be created are missing from the last column.',
    'cost.title': 'Disk accesses to read block k of a file',
    'cost.k': 'k = {k}',
  },
  'zh-TW': {
    'n.init': '一個有 {blocks} 個區塊的空磁碟。請建立、擴充、刪除與讀取檔案。',
    'n.exists': '檔案 {name} 已經存在，狀態沒有改變。',
    'n.noFile': '沒有名為 {name} 的檔案，狀態沒有改變。',
    'n.badBlock': '檔案 {name} 只有 {n} 個區塊，沒有第 {block} 塊，狀態沒有改變。',
    'n.createContiguous':
      '檔案 {name}（{size} 個區塊）建立在第一段夠長的空閒區域，從區塊 {start} 開始。目錄只需記錄（起點，長度）。',
    'n.createExtent':
      '檔案 {name}（{size} 個區塊）以 {n} 個 extent 建立：目錄為每個 extent 記錄一組（起點，長度）。',
    'n.createLinked':
      '檔案 {name}（{size} 個區塊）取用最前面的空閒區塊（在磁碟上分成 {fragments} 段）；每個區塊都存著下一個區塊的編號。',
    'n.createFat':
      '檔案 {name}（{size} 個區塊）取用最前面的空閒區塊（在磁碟上分成 {fragments} 段）；串列記錄在 FAT 中。',
    'n.createIndexed':
      '檔案 {name}（{size} 個區塊）得到索引區塊 {index}，裡面列出它的所有資料區塊。',
    'n.delete': '檔案 {name} 被刪除：它的 {size} 個區塊變成空閒。',
    'n.extendInPlace': '檔案 {name} 在最後一個區塊的正後方擴充 {n} 個區塊：不必搬動任何資料。',
    'n.extendMove':
      '{name} 正後方沒有 {n} 個空閒區塊，所以整個檔案（{copied} 個區塊）被複製到從區塊 {start} 開始的新區域，再擴充 {n} 個。',
    'n.extend': '檔案 {name} 從空閒空間取得 {n} 個區塊擴充；現在由 {fragments} 段組成。',
    'n.failFull': '檔案 {name} 需要 {size} 個區塊，但只剩 {free} 個空閒，狀態沒有改變。',
    'n.failFullIndexed':
      '檔案 {name} 需要 {size} 個資料區塊加 1 個索引區塊，共 {total} 個，但只剩 {free} 個空閒，狀態沒有改變。',
    'n.failFragmented':
      '檔案 {name} 需要 {size} 個連續區塊。總共有 {free} 個空閒，但沒有任何一段夠長：這就是外部碎片。',
    'n.failIndex': '檔案 {name} 需要 {size} 個資料區塊，但一個索引區塊只能放 {cap} 個指標。',
    'n.failGrow': '檔案 {name} 無法擴充 {n} 個：找不到 {size} 個區塊長的空閒區域可以搬過去。',
    'n.failLimit': '檔案 {name} 會超過這個示範的 {max} 個區塊上限。',
    'n.readContiguous':
      '讀檔案 {name} 的第 {k} 塊：直接算出「起點 + {k}」，只要 1 次磁碟存取（區塊 {block}）。',
    'n.readExtent':
      '讀檔案 {name} 的第 {k} 塊：由（記憶體中的）extent 清單算出位址，只要 1 次磁碟存取（區塊 {block}）。',
    'n.readLinkedFirst':
      '讀檔案 {name} 的第 0 塊：它就是目錄指向的第一塊，只要 1 次磁碟存取（區塊 {block}）。',
    'n.readLinked':
      '讀檔案 {name} 的第 {k} 塊：必須依序讀第 0 … {k} 塊來沿著指標走：共 {accesses} 次磁碟存取。',
    'n.readFat':
      '讀檔案 {name} 的第 {k} 塊：在記憶體中的 FAT 走訪串列（{k} 次跳躍，沒有 I/O），再 1 次磁碟存取（區塊 {block}）。',
    'n.readIndexed':
      '讀檔案 {name} 的第 {k} 塊：先讀索引區塊，再讀資料區塊 {block}：共 2 次磁碟存取。',
    'method.label': '配置方法',
    'method.contiguous': '連續',
    'method.extent': 'Extent',
    'method.linked': '鏈結',
    'method.fat': 'FAT',
    'method.indexed': '索引',
    'disk.label': '共 {n} 個區塊的磁碟。顏色代表所屬的檔案；斜線表示空閒。',
    'disk.index': '索引',
    'disk.fat': 'FAT',
    'disk.other': '其他',
    'disk.read': '第 {n} 次讀取',
    'files.title': '目錄',
    'files.none': '沒有檔案',
    'files.contiguous': '起點 {start}、長度 {length}',
    'files.extent': '{n} 個 extent：{list}',
    'files.linked': '第一塊 {first}、最後一塊 {last}',
    'files.fat': '第一塊 {first}、FAT 串列長度 {length}',
    'files.indexed': '索引區塊 {index}、{n} 個指標',
    'ctl.create': '建立 {name}',
    'ctl.noName': '沒有可用的名稱（A–Z）',
    'ctl.size': '大小（區塊數）',
    'ctl.file': '檔案',
    'ctl.delete': '刪除',
    'ctl.extend': '擴充',
    'ctl.extendBtn': '擴充',
    'ctl.read': '讀取第幾塊',
    'ctl.readBtn': '讀取',
    'ctl.undo': '復原',
    'ctl.clear': '清除',
    'm.free': '空閒區塊',
    'm.largest': '最長的空閒區域',
    'm.meta': 'Metadata 區塊',
    'm.frag': '分成多段的檔案數',
    'm.access': '最近一次讀取的磁碟存取數',
    'm.hops': '記憶體中的指標跳躍數',
    'panel.compare': '比較',
    'cmp.method': '方法',
    'cmp.free': '空閒',
    'cmp.run': '最長區域',
    'cmp.meta': 'Metadata',
    'cmp.files': '檔案',
    'cmp.note': '到目前這一步為止的操作，在每種方法下重播。無法建立的檔案不會出現在最後一欄。',
    'cost.title': '讀取檔案第 k 塊所需的磁碟存取次數',
    'cost.k': 'k = {k}',
  },
});

export type StringKey = keyof (typeof strings)['en'];
