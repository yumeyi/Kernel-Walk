import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'The same program, the same read() call — but the file lives on the {fs} file system. Watch what changes and what does not.',
    'step.syscall':
      'The program calls read(fd, buf, n). It cannot tell which file system backs fd.',
    'step.fdget':
      'The kernel looks fd up in the process’s table and gets a struct file: the VFS “file” object, with the current position and a pointer f_op to the operations table.',
    'step.checks':
      'vfs_read() runs generic checks on the file object: was it opened for reading (f_mode), is the user buffer valid (access_ok), is the range valid (rw_verify_area, which also calls the security-module hook)? The rwx permission bits are not checked again: open() already did that.',
    'step.inode':
      'Aside: the inode object holds the file’s metadata (size, owner, permissions) and its own operations table. open() checked the permissions against it; the struct file points to it.',
    'step.dentry':
      'Aside: read() does not use the dentry. The dentry object ties the file’s name to its inode; open() used it to find the inode, and the kernel keeps it for later path lookups (the dentry cache).',
    'step.super':
      'Aside: nor the superblock. It describes the whole mounted volume — its type, block size and its own table of operations.',
    'step.dispatch':
      'vfs_read() calls f->f_op->read(...). This indirect call is the whole trick: the pointer was filled in when the file was opened, so the VFS needs no if/else on file-system types. (Current Linux calls the `read_iter` member instead; the idea is the same.)',
    'fs.ext4a':
      'ext4’s read function runs. It looks in the page cache first; only on a miss does it map the offset through the file’s extent tree to a disk block.',
    'fs.ext4b':
      'On a page-cache miss ext4 asks the block layer to read the block from the local disk, then copies the data out.',
    'fs.fata':
      'The FAT driver’s read function runs. It looks in the page cache first; only on a miss does it follow the file’s chain in the FAT table to the cluster that holds the offset.',
    'fs.fatb':
      'The cluster is read from the block device (often a USB stick) into the page cache and copied out. FAT has no permissions or inode: the driver fabricates inode fields for the VFS.',
    'fs.nfsa':
      'The NFS client’s read function runs. It first revalidates its cached copy and looks in the page cache; on a miss the data is not on any local disk, so it builds an RPC READ request naming the file handle, offset and length.',
    'fs.nfsb':
      'The request travels over the network to the server, which reads its own local file system and replies; the client caches the data and copies it out.',
    'step.back':
      'read() returns the bytes to the program. Only the middle of the picture differed between ext4, FAT and NFS; the application and the VFS did not change.',
    'scenario.label': 'File system',
    'scenario.ext4': 'ext4',
    'scenario.fat': 'FAT',
    'scenario.nfs': 'NFS',
    'phase.title': 'Stages',
    'phase.syscall': 'System call',
    'phase.vfs': 'Generic VFS code',
    'phase.dispatch': 'Dispatch',
    'phase.fs': 'File-system specific',
    'phase.return': 'Return',
    'layer.app': 'Application',
    'layer.vfs': 'VFS (generic)',
    'layer.fs': 'File-system driver',
    'layer.device': 'Disk / network',
    'obj.title': 'VFS objects',
    'obj.superblock': 'superblock — the mounted volume',
    'obj.inode': 'inode — one file’s metadata',
    'obj.dentry': 'dentry — a name linked to an inode',
    'obj.file': 'file — one open file (position, f_op)',
    'ops.title': 'file_operations->read_iter resolves to (the listing calls it read)',
    'ops.current': 'running',
  },
  'zh-TW': {
    'step.init':
      '同一個程式、同一個 read() 呼叫，但檔案位在 {fs} 檔案系統上。注意哪些東西改變、哪些沒有。',
    'step.syscall': '程式呼叫 read(fd, buf, n)。它分不出 fd 背後是哪一種檔案系統。',
    'step.fdget':
      '核心在行程的表中查 fd，得到 struct file：VFS 的「file」物件，帶有目前位置，以及指向操作表的指標 f_op。',
    'step.checks':
      'vfs_read() 對 file 物件做通用檢查：是否以讀取模式開啟（f_mode）、使用者緩衝區是否有效（access_ok）、範圍是否有效（rw_verify_area，它也會呼叫安全模組的 hook）？rwx 權限位元不會再檢查一次：open() 已經檢查過了。',
    'step.inode':
      '順帶一提：inode 物件存放檔案的 metadata（大小、擁有者、權限）與它自己的操作表。open() 依它檢查權限；struct file 指向它。',
    'step.dentry':
      '順帶一提：read() 用不到 dentry。dentry 物件把檔案的名稱與它的 inode 連在一起；open() 靠它找到 inode，核心保留它供之後的路徑解析使用（dentry 快取）。',
    'step.super':
      '順帶一提：superblock 也用不到。它描述整個已掛載的磁碟區：類型、區塊大小，以及它自己的操作表。',
    'step.dispatch':
      'vfs_read() 呼叫 f->f_op->read(...)。這個間接呼叫就是整個訣竅：指標在檔案開啟時就填好了，所以 VFS 不需要針對檔案系統類型做 if/else。（現在的 Linux 改呼叫 `read_iter` 成員，道理相同。）',
    'fs.ext4a':
      'ext4 的讀取函式開始執行。它先查 page cache；只有未命中時，才透過檔案的 extent 樹把位移量映射到磁碟區塊。',
    'fs.ext4b': 'page cache 未命中時，ext4 請區塊層從本機磁碟讀取該區塊，再把資料複製出去。',
    'fs.fata':
      'FAT 驅動程式的讀取函式開始執行。它先查 page cache；只有未命中時，才沿著檔案在 FAT 表中的鏈找到包含該位移量的叢集。',
    'fs.fatb':
      '叢集從區塊裝置（常是隨身碟）讀進 page cache 並複製出去。FAT 沒有權限或 inode：驅動程式替 VFS 偽造 inode 欄位。',
    'fs.nfsa':
      'NFS 用戶端的讀取函式開始執行。它先重新驗證快取的內容並查 page cache；未命中時資料不在任何本機磁碟上，所以它建立一個 RPC READ 請求，指明檔案 handle、位移量與長度。',
    'fs.nfsb':
      '請求經網路送到伺服器，由伺服器讀取它自己的本機檔案系統並回覆；用戶端快取資料並複製出去。',
    'step.back':
      'read() 把位元組交還給程式。ext4、FAT 與 NFS 之間只有圖中間的部分不同；應用程式與 VFS 都沒有改變。',
    'scenario.label': '檔案系統',
    'scenario.ext4': 'ext4',
    'scenario.fat': 'FAT',
    'scenario.nfs': 'NFS',
    'phase.title': '階段',
    'phase.syscall': '系統呼叫',
    'phase.vfs': '通用 VFS 程式碼',
    'phase.dispatch': '分派',
    'phase.fs': '檔案系統專屬',
    'phase.return': '返回',
    'layer.app': '應用程式',
    'layer.vfs': 'VFS（通用）',
    'layer.fs': '檔案系統驅動程式',
    'layer.device': '磁碟／網路',
    'obj.title': 'VFS 物件',
    'obj.superblock': 'superblock：已掛載的磁碟區',
    'obj.inode': 'inode：單一檔案的 metadata',
    'obj.dentry': 'dentry：與 inode 相連的名稱',
    'obj.file': 'file：一個開啟的檔案（位置、f_op）',
    'ops.title': 'file_operations 的 read_iter 解析為（程式碼簡稱 read）',
    'ops.current': '執行中',
  },
});

export type StringKey = keyof (typeof strings)['en'];
