import type { Localized } from '@/i18n/locales';

export type Fs = 'ext4' | 'fat' | 'ntfs';
export const FSES: Fs[] = ['ext4', 'fat', 'ntfs'];

export interface Region {
  id: string;
  fs: Fs;
  name: Localized;
  sub: Localized;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  role: Localized;
  detail: Localized;
  note: Localized;
}

export const REGIONS: Region[] = [
  // ------------------------------------------------------------- ext4
  {
    id: 'ext4-boot',
    fs: 'ext4',
    tone: 'muted',
    name: { en: 'Boot block', 'zh-TW': '開機區塊' },
    sub: { en: 'first 1024 bytes', 'zh-TW': '前 1024 位元組' },
    role: {
      en: 'Reserved for boot code; ext4 itself never uses it.',
      'zh-TW': '保留給開機程式碼；ext4 本身不使用。',
    },
    detail: {
      en: 'The superblock starts at byte offset 1024 regardless of block size.',
      'zh-TW': '不論區塊大小，superblock 都從位元組位移 1024 開始。',
    },
    note: {
      en: 'Bootloaders such as GRUB use this area or the space before the first partition.',
      'zh-TW': 'GRUB 等開機載入程式會使用這塊區域，或第一個分割區之前的空間。',
    },
  },
  {
    id: 'ext4-super',
    fs: 'ext4',
    tone: 'warn',
    name: { en: 'Superblock + group descriptors', 'zh-TW': 'Superblock 與群組描述子' },
    sub: { en: 'volume-wide parameters', 'zh-TW': '整個磁碟區的參數' },
    role: {
      en: 'Block size, block and inode counts, feature flags, journal location; group descriptors say where each block group’s bitmaps and inode table are.',
      'zh-TW':
        '區塊大小、區塊與 inode 數量、功能旗標、日誌位置；群組描述子說明每個區塊群組的 bitmap 與 inode 表在哪裡。',
    },
    detail: {
      en: 'Backup copies sit in some block groups (sparse_super), so a damaged primary can be recovered.',
      'zh-TW': '部分區塊群組中有備份副本（sparse_super），所以主要副本損毀時還能復原。',
    },
    note: {
      en: 'The 64-bit feature allows block numbers beyond 2³², raising the volume limit to 1 EiB.',
      'zh-TW': '64-bit 功能允許超過 2³² 的區塊編號，把磁碟區上限提高到 1 EiB。',
    },
  },
  {
    id: 'ext4-bitmaps',
    fs: 'ext4',
    tone: 'accent',
    name: { en: 'Block and inode bitmaps', 'zh-TW': '區塊與 inode bitmap' },
    sub: { en: 'per block group', 'zh-TW': '每個區塊群組各一' },
    role: {
      en: 'Bit vectors that track free data blocks and free inodes inside one group.',
      'zh-TW': '位元向量，追蹤一個群組內的空閒資料區塊與空閒 inode。',
    },
    detail: {
      en: 'A group is typically 128 MiB with 4 KiB blocks (one bitmap block covers 32,768 blocks).',
      'zh-TW': '區塊 4 KiB 時，一個群組通常是 128 MiB（一個 bitmap 區塊涵蓋 32,768 個區塊）。',
    },
    note: {
      en: 'Per-group bitmaps keep allocation local: a file’s blocks tend to stay near its inode.',
      'zh-TW': '每個群組各自的 bitmap 讓配置保持區域性：檔案的區塊傾向留在它的 inode 附近。',
    },
  },
  {
    id: 'ext4-inodes',
    fs: 'ext4',
    tone: 'accent',
    name: { en: 'Inode table', 'zh-TW': 'Inode 表' },
    sub: { en: '256-byte inodes, with extents', 'zh-TW': '256 位元組的 inode，使用 extent' },
    role: {
      en: 'One inode per file: mode, owner, times and the block map. ext4 stores up to four extents (start, length) directly in the inode; larger files use an extent tree.',
      'zh-TW':
        '每個檔案一個 inode：模式、擁有者、時間與區塊對應。ext4 直接把最多四個 extent（起點、長度）放在 inode 裡；更大的檔案使用 extent 樹。',
    },
    detail: {
      en: 'Replaces the ext2/ext3 scheme of 12 direct + 3 indirect pointers (see the inode lesson). Small files can even live inside the inode (inline data).',
      'zh-TW':
        '取代 ext2／ext3 的「12 個直接 + 3 個間接指標」做法（見 inode 那一課）。很小的檔案甚至可以放在 inode 裡（inline data）。',
    },
    note: {
      en: 'Directories use linear lists or htree (hashed B-tree) indexes.',
      'zh-TW': '目錄使用線性串列或 htree（雜湊 B-tree）索引。',
    },
  },
  {
    id: 'ext4-journal',
    fs: 'ext4',
    tone: 'ok',
    name: { en: 'Journal (jbd2)', 'zh-TW': '日誌（jbd2）' },
    sub: { en: 'a hidden file, inode 8', 'zh-TW': '隱藏的檔案，inode 8' },
    role: {
      en: 'Write-ahead log for metadata (default data=ordered mode) to survive crashes.',
      'zh-TW': 'metadata 的預寫式日誌（預設的 data=ordered 模式），用來撐過當機。',
    },
    detail: {
      en: 'Transactions are committed with a commit record and then checkpointed (see Consistency and Recovery).',
      'zh-TW': '交易以提交記錄提交，再做檢查點（見「一致性與復原」）。',
    },
    note: {
      en: 'Can be placed on a separate fast device.',
      'zh-TW': '可以放在另一個很快的裝置上。',
    },
  },
  // ------------------------------------------------------------- FAT
  {
    id: 'fat-boot',
    fs: 'fat',
    tone: 'warn',
    name: { en: 'Boot sector (BPB)', 'zh-TW': '開機磁區（BPB）' },
    sub: { en: 'sector 0', 'zh-TW': '第 0 磁區' },
    role: {
      en: 'The BIOS parameter block: bytes per sector, sectors per cluster, number of FATs, sectors per FAT, root directory cluster.',
      'zh-TW':
        'BIOS 參數區塊：每磁區位元組數、每叢集磁區數、FAT 數量、每個 FAT 的磁區數、根目錄的叢集。',
    },
    detail: {
      en: 'Doubles as the superblock: everything else is located from these fields. Also holds boot code.',
      'zh-TW': '同時也是 superblock：其他一切都由這些欄位定位。也存放開機程式碼。',
    },
    note: {
      en: 'The two-byte signature 0x55AA ends the sector.',
      'zh-TW': '兩位元組的簽章 0x55AA 位於磁區的結尾。',
    },
  },
  {
    id: 'fat-table',
    fs: 'fat',
    tone: 'accent',
    name: { en: 'File allocation tables (FAT1, FAT2)', 'zh-TW': '檔案配置表（FAT1、FAT2）' },
    sub: { en: 'one entry per cluster', 'zh-TW': '每個叢集一個項目' },
    role: {
      en: 'Entry n holds the number of the cluster that follows cluster n in its file; special values mean free (0), end of chain or bad cluster.',
      'zh-TW':
        '項目 n 存放檔案中接在叢集 n 之後的叢集編號；特殊值代表空閒（0）、鏈的結尾或壞叢集。',
    },
    detail: {
      en: 'This single table is both the allocation map (chains, see Allocation Methods) and the free-space record. FAT32 entries are 32 bits wide (28 bits used).',
      'zh-TW':
        '這一張表同時是配置圖（鏈，見「配置方法」）與空閒空間記錄。FAT32 的項目是 32 位元寬（用到 28 位元）。',
    },
    note: {
      en: 'The second copy is the table’s only redundancy (FAT32 also keeps a backup boot sector); random access to a far cluster means walking the chain (cached in memory).',
      'zh-TW':
        '第二份副本是這張表唯一的備援（FAT32 另有開機磁區的備份）；隨機存取很後面的叢集就要沿著鏈走（鏈通常快取在記憶體）。',
    },
  },
  {
    id: 'fat-root',
    fs: 'fat',
    tone: 'accent',
    name: { en: 'Root directory', 'zh-TW': '根目錄' },
    sub: {
      en: 'fixed area (FAT12/16) or a cluster chain (FAT32)',
      'zh-TW': '固定區域（FAT12/16）或叢集鏈（FAT32）',
    },
    role: {
      en: 'A linear list of 32-byte directory entries: 8.3 name, attributes, first cluster, size and timestamps. Long names use extra entries.',
      'zh-TW':
        '32 位元組目錄項目的線性串列：8.3 名稱、屬性、第一個叢集、大小與時間戳記。長檔名使用額外的項目。',
    },
    detail: {
      en: 'The directory entry itself is the file’s control block — there is no inode, so hard links are impossible.',
      'zh-TW': '目錄項目本身就是檔案的控制區塊；沒有 inode，所以不可能有硬連結。',
    },
    note: {
      en: 'No owners or permissions, only read-only/hidden/system/archive flags.',
      'zh-TW': '沒有擁有者或權限，只有唯讀／隱藏／系統／封存旗標。',
    },
  },
  {
    id: 'fat-data',
    fs: 'fat',
    tone: 'muted',
    name: { en: 'Data region (clusters)', 'zh-TW': '資料區（叢集）' },
    sub: { en: 'clusters numbered from 2', 'zh-TW': '叢集從 2 開始編號' },
    role: {
      en: 'File data in fixed-size clusters (a power-of-two number of sectors). Subdirectories are files holding directory entries.',
      'zh-TW': '檔案資料放在固定大小的叢集（2 的冪個磁區）中。子目錄是存放目錄項目的檔案。',
    },
    detail: {
      en: 'Large clusters waste space in small files (internal fragmentation); FAT32 files are limited to 4 GiB − 1 byte.',
      'zh-TW': '大叢集會讓小檔案浪費空間（內部碎片）；FAT32 的檔案最大為 4 GiB − 1 位元組。',
    },
    note: {
      en: 'No journal: an unclean unplug can leave lost chains for chkdsk to repair.',
      'zh-TW': '沒有日誌：不正常拔除可能留下遺失的鏈，要由 chkdsk 修復。',
    },
  },
  // ------------------------------------------------------------- NTFS
  {
    id: 'ntfs-boot',
    fs: 'ntfs',
    tone: 'warn',
    name: { en: 'Boot sector ($Boot)', 'zh-TW': '開機磁區（$Boot）' },
    sub: { en: 'sector 0', 'zh-TW': '第 0 磁區' },
    role: {
      en: 'Cluster size and the location of the master file table; also boot code.',
      'zh-TW': '叢集大小與主檔案表的位置；也有開機程式碼。',
    },
    detail: {
      en: 'A backup copy lives at the end of the volume.',
      'zh-TW': '磁碟區的最後有一份備份副本。',
    },
    note: {
      en: 'From here the MFT is found; everything else is described by the MFT.',
      'zh-TW': '從這裡找到 MFT；其他一切都由 MFT 描述。',
    },
  },
  {
    id: 'ntfs-mft',
    fs: 'ntfs',
    tone: 'accent',
    name: { en: 'Master file table ($MFT)', 'zh-TW': '主檔案表（$MFT）' },
    sub: { en: 'one record (typically 1 KiB) per file', 'zh-TW': '每個檔案一筆記錄（通常 1 KiB）' },
    role: {
      en: 'Each file or directory is a record made of attributes: standard information (times, flags and a security ID), file name(s) and $DATA; since NTFS 3.0 the security descriptor itself is stored once in $Secure and shared.',
      'zh-TW':
        '每個檔案或目錄是一筆由屬性組成的記錄：標準資訊（含時間、旗標與一個安全識別碼）、檔名與 $DATA；NTFS 3.0 起，安全描述子本身集中存放在 $Secure 中共用。',
    },
    detail: {
      en: 'Small files are stored inside the record (a resident attribute); larger ones keep a list of runs (start cluster, length) — extents again.',
      'zh-TW':
        '小檔案直接存在記錄裡（resident 屬性）；較大的檔案保存一串 run（起始叢集、長度），也就是 extent。',
    },
    note: {
      en: 'The MFT is itself a file (record 0), and a mirror of its first records ($MFTMirr) guards against damage.',
      'zh-TW': 'MFT 本身也是一個檔案（第 0 筆記錄），其前幾筆記錄的鏡像（$MFTMirr）可防損毀。',
    },
  },
  {
    id: 'ntfs-meta',
    fs: 'ntfs',
    tone: 'ok',
    name: {
      en: 'Metadata files ($LogFile, $Bitmap, …)',
      'zh-TW': 'Metadata 檔案（$LogFile、$Bitmap……）',
    },
    sub: { en: 'everything is a file', 'zh-TW': '一切都是檔案' },
    role: {
      en: '$LogFile is the metadata journal; $Bitmap is the cluster bit vector; $Volume, $Secure (shared security descriptors), $UpCase and $Extend complete the set.',
      'zh-TW':
        '$LogFile 是 metadata 日誌；$Bitmap 是叢集位元向量；$Volume、$Secure（共用的安全描述子）、$UpCase 與 $Extend 組成其餘部分。',
    },
    detail: {
      en: 'Because metadata are ordinary files in the MFT, the volume can grow and be repaired flexibly.',
      'zh-TW': '因為 metadata 是 MFT 裡一般的檔案，磁碟區能彈性地成長與修復。',
    },
    note: {
      en: 'Journaling covers metadata, not file contents.',
      'zh-TW': '日誌涵蓋的是 metadata，不含檔案內容。',
    },
  },
  {
    id: 'ntfs-index',
    fs: 'ntfs',
    tone: 'accent',
    name: { en: 'Directory B-trees', 'zh-TW': '目錄 B-tree' },
    sub: { en: '$INDEX_ROOT / $INDEX_ALLOCATION', 'zh-TW': '$INDEX_ROOT／$INDEX_ALLOCATION' },
    role: {
      en: 'A directory is a B-tree of file names (sorted) whose entries point to MFT records.',
      'zh-TW': '目錄是一棵以檔名排序的 B-tree，項目指向 MFT 記錄。',
    },
    detail: {
      en: 'Lookups stay fast in directories with millions of files; names are stored in Unicode.',
      'zh-TW': '即使目錄有數百萬個檔案，查找也很快；名稱以 Unicode 儲存。',
    },
    note: {
      en: 'Per-file ACLs, alternate data streams, compression and encryption are other attributes.',
      'zh-TW': '每個檔案的 ACL、alternate data stream、壓縮與加密都是其他的屬性。',
    },
  },
];

export const TOURS: { id: string; question: Localized; fs: Fs; select: string }[] = [
  {
    id: 'chain',
    question: {
      en: 'Where does FAT keep the “next block” pointers?',
      'zh-TW': 'FAT 把「下一個區塊」的指標放在哪裡？',
    },
    fs: 'fat',
    select: 'fat-table',
  },
  {
    id: 'extent',
    question: {
      en: 'How does ext4 describe a big file’s blocks compactly?',
      'zh-TW': 'ext4 如何精簡地描述大檔案的區塊？',
    },
    fs: 'ext4',
    select: 'ext4-inodes',
  },
  {
    id: 'small',
    question: {
      en: 'Where does NTFS store a tiny file’s data?',
      'zh-TW': 'NTFS 把很小檔案的資料放在哪裡？',
    },
    fs: 'ntfs',
    select: 'ntfs-mft',
  },
  {
    id: 'journal',
    question: {
      en: 'Which of the three has no journal at all?',
      'zh-TW': '三者之中，哪一個完全沒有日誌？',
    },
    fs: 'fat',
    select: 'fat-data',
  },
];

export const COMPARE: {
  id: string;
  label: Localized;
  ext4: Localized;
  fat: Localized;
  ntfs: Localized;
}[] = [
  {
    id: 'alloc',
    label: { en: 'Allocation', 'zh-TW': '配置方法' },
    ext4: { en: 'extents (older: multilevel index)', 'zh-TW': 'extent（舊版：多層索引）' },
    fat: { en: 'linked clusters via the FAT', 'zh-TW': '透過 FAT 把叢集串成鏈' },
    ntfs: { en: 'runs (extents) in MFT records', 'zh-TW': 'MFT 記錄中的 run（extent）' },
  },
  {
    id: 'free',
    label: { en: 'Free space', 'zh-TW': '空閒空間' },
    ext4: { en: 'per-group bit vectors', 'zh-TW': '每個群組的位元向量' },
    fat: { en: 'entries equal to 0 in the FAT', 'zh-TW': 'FAT 中值為 0 的項目' },
    ntfs: { en: 'one $Bitmap file', 'zh-TW': '一個 $Bitmap 檔案' },
  },
  {
    id: 'dir',
    label: { en: 'Directories', 'zh-TW': '目錄' },
    ext4: { en: 'lists, indexed by htree', 'zh-TW': '串列，以 htree 索引' },
    fat: { en: 'linear lists of 32-byte entries', 'zh-TW': '32 位元組項目的線性串列' },
    ntfs: { en: 'B-trees', 'zh-TW': 'B-tree' },
  },
  {
    id: 'crash',
    label: { en: 'Crash safety', 'zh-TW': '當機安全' },
    ext4: { en: 'metadata journal (jbd2)', 'zh-TW': 'Metadata 日誌（jbd2）' },
    fat: { en: 'none (chkdsk afterwards)', 'zh-TW': '無（事後用 chkdsk）' },
    ntfs: { en: 'metadata journal ($LogFile)', 'zh-TW': 'Metadata 日誌（$LogFile）' },
  },
  {
    id: 'perm',
    label: { en: 'Permissions', 'zh-TW': '權限' },
    ext4: {
      en: 'UNIX mode bits + optional POSIX ACLs',
      'zh-TW': 'UNIX 模式位元 + 選用的 POSIX ACL',
    },
    fat: { en: 'none', 'zh-TW': '無' },
    ntfs: { en: 'ACLs on every object', 'zh-TW': '每個物件都有 ACL' },
  },
  {
    id: 'links',
    label: { en: 'Links', 'zh-TW': '連結' },
    ext4: { en: 'hard and symbolic links', 'zh-TW': '硬連結與符號連結' },
    fat: { en: 'none', 'zh-TW': '無' },
    ntfs: { en: 'hard links, junctions, symbolic links', 'zh-TW': '硬連結、junction、符號連結' },
  },
];
