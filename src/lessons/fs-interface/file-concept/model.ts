import type { Localized } from '@/i18n/locales';

export type FieldId = 'name' | 'type' | 'mode' | 'links' | 'owner' | 'size' | 'times' | 'inode';
export type SampleId = 'regular' | 'directory' | 'symlink' | 'device';
/** Where the kernel/file system keeps the attribute (`ref`: the inode number, which is not a
 *  field inside the inode but its index, stored in each directory entry that names it). */
export type Home = 'dirent' | 'inode' | 'ref';

export interface Field {
  id: FieldId;
  home: Home;
  /** Member of `struct stat` that carries it (shown as code), or a description when it is not
   *  in `struct stat` at all (the name). */
  member: string | Localized;
  name: Localized;
  meaning: Localized;
  pitfall: Localized;
}

export const FIELDS: Record<FieldId, Field> = {
  name: {
    id: 'name',
    home: 'dirent',
    member: {
      en: 'the directory entry (not in `struct stat`)',
      'zh-TW': '目錄項目（directory entry），不在 `struct stat` 裡',
    },
    name: { en: 'Name', 'zh-TW': '名稱' },
    meaning: {
      en: 'The human-readable name. In UNIX file systems it is not an attribute of the file at all: it lives in a directory entry that maps the name to an inode number, so one file can have several names (hard links) and `stat()` cannot return it.',
      'zh-TW':
        '給人讀的名稱。在 UNIX 檔案系統中它根本不是檔案的屬性：它存在目錄項目裡，把名稱對應到 inode 編號，所以一個檔案可以有多個名稱（硬連結，hard link），`stat()` 也查不到它。',
    },
    pitfall: {
      en: 'Renaming a file edits a directory entry; the inode number, size, owner, permissions and data stay the same. (Linux file systems do bump the inode’s ctime, the time of the last metadata change.)',
      'zh-TW':
        '改名修改的是目錄項目；inode 編號、大小、擁有者、權限與資料都不變。（Linux 的檔案系統會更新 inode 的 ctime，也就是最後一次 metadata 變更的時間。）',
    },
  },
  type: {
    id: 'type',
    home: 'inode',
    member: 'st_mode & S_IFMT',
    name: { en: 'Type', 'zh-TW': '類型' },
    meaning: {
      en: 'Tells the kernel how to interpret the file: regular file, directory, symbolic link, character or block device, pipe, socket. The type is stored in the inode, not guessed from the name — a `.txt` extension is only a hint for people and applications.',
      'zh-TW':
        '告訴核心如何解讀這個檔案：一般檔案、目錄、符號連結、字元或區塊裝置、pipe、socket。類型存在 inode 裡，不是從名稱猜出來的；`.txt` 副檔名只是給人與應用程式看的提示。',
    },
    pitfall: {
      en: 'Do not test the type with `(st_mode & S_IFREG)`; use the macros `S_ISREG()`, `S_ISDIR()`, … because the type is a multi-bit field, not independent flags.',
      'zh-TW':
        '不要用 `(st_mode & S_IFREG)` 判斷類型；應該用 `S_ISREG()`、`S_ISDIR()` 等巨集，因為類型是多位元欄位，不是各自獨立的旗標。',
    },
  },
  mode: {
    id: 'mode',
    home: 'inode',
    member: 'st_mode & 07777',
    name: { en: 'Permissions', 'zh-TW': '權限' },
    meaning: {
      en: 'Nine rwx bits for owner, group and others, plus setuid, setgid and the sticky bit. They decide who may read, write or execute the file (full treatment in Permissions and ACLs).',
      'zh-TW':
        '分給擁有者、群組與其他人的 9 個 rwx 位元，再加上 setuid、setgid 與 sticky bit。它們決定誰可以讀取、寫入或執行檔案（完整說明見「權限與 ACL」）。',
    },
    pitfall: {
      en: 'For a directory, `x` means “may traverse”, not “may run”; for a symbolic link the permission bits are ignored.',
      'zh-TW':
        '對目錄而言，`x` 表示「可以進入／穿越」而不是「可以執行」；符號連結的權限位元則被忽略。',
    },
  },
  links: {
    id: 'links',
    home: 'inode',
    member: 'st_nlink',
    name: { en: 'Link count', 'zh-TW': '連結數' },
    meaning: {
      en: 'How many directory entries point at this inode. `rm` removes one entry and decrements the count; the data blocks are freed only when the count reaches 0 and no process still has the file open.',
      'zh-TW':
        '有多少個目錄項目指向這個 inode。`rm` 只移除一個項目並把計數減 1；只有計數降到 0、而且沒有行程仍開著檔案時，資料區塊才會被釋放。',
    },
    pitfall: {
      en: 'A directory’s count is 2 plus its number of subdirectories (its own entry, its `.`, and each child’s `..`) on traditional file systems such as ext4; Btrfs, for example, always reports 1.',
      'zh-TW':
        '目錄的連結數是 2 加上子目錄數（它自己的項目、它的 `.`，以及每個子目錄的 `..`），這是 ext4 等傳統檔案系統的情形；例如 Btrfs 一律回報 1。',
    },
  },
  owner: {
    id: 'owner',
    home: 'inode',
    member: 'st_uid, st_gid',
    name: { en: 'Owner & group', 'zh-TW': '擁有者與群組' },
    meaning: {
      en: 'Numeric user and group IDs. The kernel only stores numbers; `ls -l` translates them to names by looking them up in the user database.',
      'zh-TW':
        '數字形式的使用者 ID 與群組 ID。核心只存數字；`ls -l` 才會查使用者資料庫把它們翻成名稱。',
    },
    pitfall: {
      en: 'Copying a disk image to a machine with different user IDs makes files appear to belong to someone else.',
      'zh-TW': '把磁碟映像檔搬到使用者 ID 不同的機器上，檔案看起來就會屬於別人。',
    },
  },
  size: {
    id: 'size',
    home: 'inode',
    member: 'st_size, st_blocks',
    name: { en: 'Size', 'zh-TW': '大小' },
    meaning: {
      en: 'Logical size in bytes (`st_size`) versus space actually allocated in 512-byte units (`st_blocks`). They differ: block rounding makes the allocation larger, while a sparse file has holes that take no blocks at all.',
      'zh-TW':
        '邏輯大小（`st_size`，單位位元組）與實際配置的空間（`st_blocks`，以 512 位元組為單位）。兩者不同：區塊對齊讓配置量較大；稀疏檔案（sparse file）的「洞」則完全不占區塊。',
    },
    pitfall: {
      en: 'For a symbolic link the size is the length of the target path; for a directory it is file-system dependent; for a device it is 0.',
      'zh-TW': '符號連結的大小是目標路徑的長度；目錄的大小依檔案系統而定；裝置檔則是 0。',
    },
  },
  times: {
    id: 'times',
    home: 'inode',
    member: 'st_atime, st_mtime, st_ctime',
    name: { en: 'Timestamps', 'zh-TW': '時間戳記' },
    meaning: {
      en: 'Three times: last access (atime), last content change (mtime) and last inode change (ctime — permissions, link count, …; not “creation time”). Many systems mount with `relatime`, so atime is updated only occasionally.',
      'zh-TW':
        '三個時間：最後存取（atime）、最後內容修改（mtime）、最後 inode 變更（ctime，例如權限、連結數改變；並不是「建立時間」）。許多系統以 `relatime` 掛載，atime 只會偶爾更新。',
    },
    pitfall: {
      en: 'Updating atime on every read turns reads into writes, which is why modern defaults relax it.',
      'zh-TW': '每次讀取都更新 atime，會讓讀取變成寫入，所以現代系統的預設值放寬了這項更新。',
    },
  },
  inode: {
    id: 'inode',
    home: 'ref',
    member: 'st_ino, st_dev',
    name: { en: 'Inode number', 'zh-TW': 'Inode 編號' },
    meaning: {
      en: 'The identity of the file inside one file system: the index of its inode in the inode table. Directory entries store this number to point at the inode; the inode itself does not need to store it. The pair (`st_dev`, `st_ino`) is unique system-wide: two paths with the same pair are the same file.',
      'zh-TW':
        '檔案在同一個檔案系統內的身分：它的 inode 在 inode 表中的索引。目錄項目存放這個編號來指向 inode；inode 本身不需要存它。(`st_dev`, `st_ino`) 這一對在整個系統內唯一：兩個路徑若有相同的一對，就是同一個檔案。',
    },
    pitfall: {
      en: 'Inode numbers are only meaningful within one file system, which is why a hard link cannot cross file systems.',
      'zh-TW': 'inode 編號只在同一個檔案系統內有意義，所以硬連結不能跨檔案系統。',
    },
  },
};

export const FIELD_ORDER: FieldId[] = [
  'name',
  'inode',
  'type',
  'mode',
  'links',
  'owner',
  'size',
  'times',
];

export interface Sample {
  id: SampleId;
  /** What the content is, for the “internal structure” line. */
  structure: Localized;
  /** Shown values; `type` is the `ls -l` first character. */
  values: Record<FieldId, string>;
  /** Which attributes behave unusually for this type, with an explanation. */
  note: Localized;
  /** The fields the note is about: it is shown only when one of them is selected. */
  noteFields: FieldId[];
}

export const SAMPLES: Record<SampleId, Sample> = {
  regular: {
    id: 'regular',
    structure: {
      en: 'An unstructured sequence of bytes. The kernel does not know whether it is text, an image or a database; the programs that read it decide.',
      'zh-TW': '沒有結構的位元組序列。核心不知道它是文字、圖片還是資料庫；由讀取它的程式自行解讀。',
    },
    values: {
      name: 'report.txt',
      inode: '131074',
      type: '-',
      mode: '0644  rw-r--r--',
      links: '1',
      owner: '1000 / 1000',
      size: '5321 B · st_blocks 16',
      times: '2026-11-18 09:12',
    },
    noteFields: ['size'],
    note: {
      en: '5321 bytes fit in 2 blocks of 4 KiB, so 16 sectors (8 KiB) are allocated: the allocation is larger than the size.',
      'zh-TW':
        '5321 位元組需要 2 個 4 KiB 區塊，所以配置了 16 個磁區（8 KiB）：配置量大於檔案大小。',
    },
  },
  directory: {
    id: 'directory',
    structure: {
      en: 'A list of (name, inode number) pairs. Reading it with `read()` is not allowed; programs use `opendir()`/`readdir()`.',
      'zh-TW':
        '一份（名稱，inode 編號）的清單。不能用 `read()` 讀它；程式要用 `opendir()`／`readdir()`。',
    },
    values: {
      name: 'docs',
      inode: '131080',
      type: 'd',
      mode: '0755  rwxr-xr-x',
      links: '3',
      owner: '1000 / 1000',
      size: '4096 B · st_blocks 8',
      times: '2026-11-19 14:03',
    },
    noteFields: ['links', 'size'],
    note: {
      en: 'Link count 3 = the entry in the parent, its own `.`, and the `..` of its one subdirectory. Its size is the space for the entries, not the size of its contents.',
      'zh-TW':
        '連結數 3 = 在父目錄中的項目、它自己的 `.`，以及它唯一子目錄的 `..`。大小是存放項目所需的空間，不是內容的總大小。',
    },
  },
  symlink: {
    id: 'symlink',
    structure: {
      en: 'A short string — the path of another file. The kernel substitutes it during path lookup; the link has its own inode and does not keep its target alive.',
      'zh-TW':
        '一小段字串，也就是另一個檔案的路徑。核心在解析路徑時把它代換進去；連結本身有自己的 inode，也不會讓目標檔案保持存在。',
    },
    values: {
      name: 'latest → report.txt',
      inode: '131090',
      type: 'l',
      mode: '0777  rwxrwxrwx',
      links: '1',
      owner: '1000 / 1000',
      size: '10 B · st_blocks 0',
      times: '2026-11-19 10:30',
    },
    noteFields: ['size', 'mode'],
    note: {
      en: 'Size 10 is the length of the text "report.txt". Short targets are stored inside the inode itself, so no data block is used. Permissions always show 777 and are not checked.',
      'zh-TW':
        '大小 10 就是字串 "report.txt" 的長度。很短的目標會直接存在 inode 裡，不需要資料區塊。權限永遠顯示 777，而且不會被檢查。',
    },
  },
  device: {
    id: 'device',
    structure: {
      en: 'No data on the file system at all. The inode holds a device number (major, minor) that selects a driver; reads and writes go to the driver.',
      'zh-TW':
        '在檔案系統上完全沒有資料。inode 存放的是裝置編號（major、minor），用來選擇驅動程式；讀寫都交給驅動程式處理。',
    },
    values: {
      name: 'sda',
      inode: '412',
      type: 'b',
      mode: '0660  rw-rw----',
      links: '1',
      owner: '0 / 6',
      size: '0 B · st_blocks 0',
      times: '2026-11-20 08:01',
    },
    noteFields: ['size', 'type'],
    note: {
      en: 'Size is 0 even though the disk is large: the file is only a name for a driver. `st_rdev` (not shown) carries the major/minor numbers, e.g. 8:0.',
      'zh-TW':
        '即使磁碟很大，大小仍是 0：這個檔案只是驅動程式的名字。`st_rdev`（圖中未顯示）存放 major／minor 編號，例如 8:0。',
    },
  },
};

export const SAMPLE_ORDER: SampleId[] = ['regular', 'directory', 'symlink', 'device'];

const TYPE_MARK: Record<SampleId, string> = {
  regular: 'type-reg',
  directory: 'type-dir',
  symlink: 'type-lnk',
  device: 'type-blk',
};

/** Code marks for the selected row: the type row lights only the branch this sample takes. */
export function codeMarks(selected: FieldId | null, sample: SampleId): string[] {
  if (!selected) return [];
  return [selected === 'type' ? TYPE_MARK[sample] : selected];
}
