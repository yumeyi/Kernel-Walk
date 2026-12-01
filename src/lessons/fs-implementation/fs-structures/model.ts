import type { Localized } from '@/i18n/locales';

export type Tab = 'layers' | 'disk' | 'memory';
export const TABS: Tab[] = ['layers', 'disk', 'memory'];

export interface Item {
  id: string;
  tab: Tab;
  name: Localized;
  sub: Localized;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  role: Localized;
  example: Localized;
  note: Localized;
}

export const ITEMS: Item[] = [
  // ---- layers (top to bottom)
  {
    id: 'app',
    tab: 'layers',
    tone: 'muted',
    name: { en: 'Application programs', 'zh-TW': '應用程式' },
    sub: { en: 'open(), read(), write()', 'zh-TW': 'open()、read()、write()' },
    role: {
      en: 'Name files by path and ask for bytes. They know nothing about disks, blocks or inodes.',
      'zh-TW': '用路徑名稱指定檔案並要求位元組；不知道磁碟、區塊或 inode。',
    },
    example: {
      en: '`read(fd, buf, 100)` — “give me 100 bytes”.',
      'zh-TW': '`read(fd, buf, 100)`：「給我 100 個位元組」。',
    },
    note: {
      en: 'The system-call interface is the contract; everything below can change freely.',
      'zh-TW': '系統呼叫介面是約定；其下的一切都可以自由改變。',
    },
  },
  {
    id: 'logical',
    tab: 'layers',
    tone: 'accent',
    name: { en: 'Logical file system', 'zh-TW': '邏輯檔案系統' },
    sub: { en: 'names, directories, metadata, protection', 'zh-TW': '名稱、目錄、metadata、保護' },
    role: {
      en: 'Manages metadata: turns a path into a file-control block (inode), checks permissions and manages the directory structure.',
      'zh-TW': '管理 metadata：把路徑轉成檔案控制區塊（inode）、檢查權限、管理目錄結構。',
    },
    example: {
      en: 'Resolve `/home/me/a.txt` to inode 131074 and check that the caller may read it.',
      'zh-TW': '把 `/home/me/a.txt` 解析成 inode 131074，並檢查呼叫者能不能讀取。',
    },
    note: {
      en: 'The virtual file system (VFS) sits at this level so that several file-system types can coexist.',
      'zh-TW': '虛擬檔案系統（VFS）位於這一層，讓多種檔案系統並存。',
    },
  },
  {
    id: 'organization',
    tab: 'layers',
    tone: 'accent',
    name: { en: 'File-organization module', 'zh-TW': '檔案組織模組' },
    sub: { en: 'logical block → physical block', 'zh-TW': '邏輯區塊 → 實體區塊' },
    role: {
      en: 'Knows how a file’s blocks are allocated and where free space is, so it can translate “block k of this file” into a block number on the volume.',
      'zh-TW':
        '知道檔案的區塊如何配置、空閒空間在哪裡，因此能把「這個檔案的第 k 塊」轉成磁碟區上的區塊編號。',
    },
    example: {
      en: 'Block 3 of the file is volume block 8021 (via direct pointers); a write needs a free block from the bitmap.',
      'zh-TW':
        '檔案的第 3 塊是磁碟區的第 8021 塊（經由直接指標）；寫入時要從 bitmap 取一個空閒區塊。',
    },
    note: {
      en: 'Allocation methods and free-space management live here.',
      'zh-TW': '配置方法與空閒空間管理就在這一層。',
    },
  },
  {
    id: 'basic',
    tab: 'layers',
    tone: 'ok',
    name: { en: 'Basic file system', 'zh-TW': '基本檔案系統' },
    sub: { en: 'generic block read/write, buffer cache', 'zh-TW': '通用的區塊讀寫、緩衝快取' },
    role: {
      en: 'Issues generic “read/write physical block N” commands to the device layer and manages the buffer and page caches.',
      'zh-TW': '向裝置層發出通用的「讀／寫實體區塊 N」命令，並管理緩衝與 page cache。',
    },
    example: {
      en: '“Read block 8021 of /dev/sda1” — served from the cache if present.',
      'zh-TW': '「讀 /dev/sda1 的第 8021 塊」；若已在快取中就直接由快取供應。',
    },
    note: {
      en: 'Also where I/O scheduling for the block layer happens.',
      'zh-TW': '區塊層的 I/O 排程也發生在這裡。',
    },
  },
  {
    id: 'control',
    tab: 'layers',
    tone: 'ok',
    name: { en: 'I/O control (drivers)', 'zh-TW': 'I/O 控制（驅動程式）' },
    sub: { en: 'device drivers, interrupt handlers', 'zh-TW': '裝置驅動程式、ISR' },
    role: {
      en: 'Translates “read block N” into device-specific commands and register writes, and handles the completion interrupt.',
      'zh-TW': '把「讀區塊 N」翻譯成特定裝置的命令與暫存器寫入，並處理完成中斷。',
    },
    example: {
      en: 'An NVMe driver builds a submission-queue entry and rings the doorbell.',
      'zh-TW': 'NVMe 驅動程式建立 submission queue 項目並按下 doorbell。',
    },
    note: { en: 'See the Device I/O chapter.', 'zh-TW': '見「裝置 I/O」那一章。' },
  },
  {
    id: 'device',
    tab: 'layers',
    tone: 'muted',
    name: { en: 'Devices', 'zh-TW': '裝置' },
    sub: { en: 'HDD, SSD, NVMe, network storage', 'zh-TW': 'HDD、SSD、NVMe、網路儲存' },
    role: { en: 'Store the blocks.', 'zh-TW': '存放區塊。' },
    example: { en: 'A 4 KiB-block SSD partition.', 'zh-TW': '以 4 KiB 為區塊的 SSD 分割區。' },
    note: {
      en: 'Layering reduces duplication — many file systems share one driver — at some cost in performance.',
      'zh-TW': '分層減少了重複（許多檔案系統共用同一個驅動程式），代價是一點效能。',
    },
  },
  // ---- on disk
  {
    id: 'boot',
    tab: 'disk',
    tone: 'warn',
    name: { en: 'Boot control block', 'zh-TW': '開機控制區塊' },
    sub: { en: 'first block of the volume', 'zh-TW': '磁碟區的第一個區塊' },
    role: {
      en: 'Holds what the firmware needs to start an operating system from this volume. Empty if the volume has no OS.',
      'zh-TW': '存放韌體從這個磁碟區啟動作業系統所需的資訊；磁碟區上沒有 OS 時則是空的。',
    },
    example: {
      en: 'UFS: boot block. NTFS: partition boot sector. ext4: reserves the first 1024 bytes for boot code.',
      'zh-TW': 'UFS：boot block。NTFS：分割區開機磁區。ext4：保留前 1024 位元組給開機程式碼。',
    },
    note: { en: 'See the boot process lesson.', 'zh-TW': '見開機流程那一課。' },
  },
  {
    id: 'superblock',
    tab: 'disk',
    tone: 'warn',
    name: { en: 'Volume control block (superblock)', 'zh-TW': '磁碟區控制區塊（superblock）' },
    sub: {
      en: 'block size, block count, free blocks, free inodes',
      'zh-TW': '區塊大小、區塊數、空閒區塊、空閒 inode',
    },
    role: {
      en: 'Describes the whole file system: its type, block size, number of blocks and inodes, free counts and pointers to the other structures. Read first when mounting.',
      'zh-TW':
        '描述整個檔案系統：類型、區塊大小、區塊與 inode 數量、空閒數量，以及指向其他結構的指標。掛載時最先讀取。',
    },
    example: {
      en: 'ext4 keeps the primary copy at byte 1024 and backup copies in some block groups.',
      'zh-TW': 'ext4 的主要副本在位元組 1024，並在部分區塊群組放備份。',
    },
    note: {
      en: 'Corrupting it makes the volume unmountable, which is why copies exist.',
      'zh-TW': '它損毀會讓磁碟區無法掛載，所以才有備份副本。',
    },
  },
  {
    id: 'directory',
    tab: 'disk',
    tone: 'accent',
    name: { en: 'Directory structure', 'zh-TW': '目錄結構' },
    sub: { en: 'names → inode numbers', 'zh-TW': '名稱 → inode 編號' },
    role: {
      en: 'Organizes the files of the volume. In UNIX file systems a directory is a file whose content is (name, inode number) entries.',
      'zh-TW':
        '組織磁碟區上的檔案。UNIX 類檔案系統中，目錄是一個內容為（名稱，inode 編號）項目的檔案。',
    },
    example: { en: '`report.txt → 131074`', 'zh-TW': '`report.txt → 131074`' },
    note: {
      en: 'NTFS directories are B-tree indexes of file names that point to records in the master file table; each file’s record also keeps its own name(s) in a `$FILE_NAME` attribute.',
      'zh-TW':
        'NTFS 的目錄是檔名的 B-tree 索引，指向主檔案表中的記錄；每個檔案的記錄也在 `$FILE_NAME` 屬性中保存自己的名稱。',
    },
  },
  {
    id: 'inode',
    tab: 'disk',
    tone: 'accent',
    name: { en: 'File control block (inode)', 'zh-TW': '檔案控制區塊（inode）' },
    sub: {
      en: 'one per file: attributes + block pointers',
      'zh-TW': '每個檔案一個：屬性 + 區塊指標',
    },
    role: {
      en: 'Holds the file’s permissions, owner, size, timestamps and the pointers to its data blocks.',
      'zh-TW': '存放檔案的權限、擁有者、大小、時間戳記，以及指向資料區塊的指標。',
    },
    example: {
      en: 'A fixed-size record (256 bytes on ext4) in the inode table, found by inode number.',
      'zh-TW': 'inode 表中的固定大小記錄（ext4 為 256 位元組），用 inode 編號找到。',
    },
    note: {
      en: 'The name is not here — see the file concept lesson.',
      'zh-TW': '名稱不在這裡，見檔案概念那一課。',
    },
  },
  // ---- in memory
  {
    id: 'mount',
    tab: 'memory',
    tone: 'warn',
    name: { en: 'Mount table', 'zh-TW': '掛載表' },
    sub: { en: 'one entry per mounted volume', 'zh-TW': '每個已掛載的磁碟區一個項目' },
    role: {
      en: 'Records each mounted volume, its mount point and a pointer to its in-memory superblock.',
      'zh-TW': '記錄每個已掛載的磁碟區、它的掛載點，以及指向記憶體中 superblock 的指標。',
    },
    example: { en: '`/dev/sda2 on / type ext4`', 'zh-TW': '`/dev/sda2 on / type ext4`' },
    note: {
      en: 'Used by path resolution to cross file-system boundaries.',
      'zh-TW': '路徑解析用它來跨越檔案系統邊界。',
    },
  },
  {
    id: 'dcache',
    tab: 'memory',
    tone: 'accent',
    name: { en: 'Directory cache', 'zh-TW': '目錄快取' },
    sub: { en: 'recently used name → inode lookups', 'zh-TW': '最近使用過的名稱 → inode 查找' },
    role: {
      en: 'Remembers the result of path-component lookups so that repeated opens of the same file do not read directory blocks again.',
      'zh-TW': '記住路徑元件的查找結果，使重複開啟同一個檔案時不必再讀目錄區塊。',
    },
    example: { en: 'Linux calls its entries dentries.', 'zh-TW': 'Linux 稱它的項目為 dentry。' },
    note: {
      en: 'Also caches negative results (“no such name”).',
      'zh-TW': '也會快取否定的結果（「沒有這個名稱」）。',
    },
  },
  {
    id: 'system-open',
    tab: 'memory',
    tone: 'ok',
    name: { en: 'System-wide open-file table', 'zh-TW': '系統層開啟檔案表' },
    sub: {
      en: 'pointer to the in-memory inode + offset + open count',
      'zh-TW': '指向記憶體中 inode 的指標 + 位移量 + 開啟計數',
    },
    role: {
      en: 'One entry per open file description: points to the in-memory inode and holds the current offset and the access mode.',
      'zh-TW': '每個開啟的檔案描述一個項目：指向記憶體中的 inode，並存放目前位移量與存取模式。',
    },
    example: { en: '`struct file` in Linux.', 'zh-TW': 'Linux 的 `struct file`。' },
    note: { en: 'Covered in detail in Open-File Tables.', 'zh-TW': '細節見「開啟檔案表」。' },
  },
  {
    id: 'process-open',
    tab: 'memory',
    tone: 'ok',
    name: { en: 'Per-process open-file table', 'zh-TW': '每個行程的開啟檔案表' },
    sub: { en: 'file descriptor → system-wide entry', 'zh-TW': '檔案描述子 → 系統層項目' },
    role: {
      en: 'Indexed by file descriptor; each slot points into the system-wide table.',
      'zh-TW': '以檔案描述子為索引；每個欄位指向系統層表。',
    },
    example: { en: 'fd 3 → entry #7', 'zh-TW': 'fd 3 → 項目 #7' },
    note: {
      en: 'This is the only per-process part; everything else is shared.',
      'zh-TW': '這是唯一屬於行程的部分，其他都是共用的。',
    },
  },
  {
    id: 'buffer',
    tab: 'memory',
    tone: 'muted',
    name: { en: 'Buffer / page cache', 'zh-TW': '緩衝／page cache' },
    sub: { en: 'cached disk blocks', 'zh-TW': '快取的磁碟區塊' },
    role: {
      en: 'Holds recently used data and metadata blocks so repeated reads avoid the disk and writes can be batched.',
      'zh-TW': '保存最近使用的資料與 metadata 區塊，讓重複讀取不必碰磁碟，寫入也能批次進行。',
    },
    example: {
      en: 'Linux’s page cache is shared with memory-mapped files.',
      'zh-TW': 'Linux 的 page cache 與記憶體映射檔案共用。',
    },
    note: { en: 'See File-System Performance.', 'zh-TW': '見「檔案系統效能」。' },
  },
];

export const TOURS: { id: string; question: Localized; tab: Tab; select: string }[] = [
  {
    id: 'mount-read',
    question: {
      en: 'What does the kernel read first when mounting a volume?',
      'zh-TW': '掛載磁碟區時，核心最先讀什麼？',
    },
    tab: 'disk',
    select: 'superblock',
  },
  {
    id: 'where-name',
    question: { en: 'Where is the file name stored?', 'zh-TW': '檔名存在哪裡？' },
    tab: 'disk',
    select: 'directory',
  },
  {
    id: 'translate',
    question: {
      en: 'Which layer turns “block 3 of the file” into a disk block number?',
      'zh-TW': '哪一層把「檔案的第 3 塊」轉成磁碟區塊編號？',
    },
    tab: 'layers',
    select: 'organization',
  },
  {
    id: 'fd',
    question: { en: 'What does a file descriptor index?', 'zh-TW': '檔案描述子是什麼的索引？' },
    tab: 'memory',
    select: 'process-open',
  },
  {
    id: 'repeat',
    question: {
      en: 'Why is opening a file a second time faster?',
      'zh-TW': '為什麼第二次開啟同一個檔案比較快？',
    },
    tab: 'memory',
    select: 'dcache',
  },
];
