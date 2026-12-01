import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'Goal: open {path} and read 100 bytes. The volume has 4 KiB blocks; the root directory is inode 2. We count every disk read.',
    'step.syscall': 'The program calls open("{path}"). The kernel starts a path walk.',
    'step.start':
      'Path resolution begins at the root directory, inode {ino}. Each component needs the directory’s inode and one of its data blocks.',
    'step.dentryHit':
      'The directory cache already knows “{name}” → inode {ino}: no directory I/O at all for this component.',
    'step.dirInodeHit': 'Inode {ino} (directory {name}) is in the cache.',
    'step.dirInodeRead':
      'Disk read: load the inode of directory {name} (inode {ino}) to find where its entries live.',
    'step.dirBlockHit': 'The directory block {block} is cached.',
    'step.dirBlockRead': 'Disk read: directory block {block}, searched for “{name}”.',
    'step.found':
      'Found “{name}” → inode {ino}. The entry goes into the directory cache for next time.',
    'step.fileInodeStart':
      'The last component is the file itself. The kernel needs its inode {ino}.',
    'step.fileInodeHit': 'The inode of the file is cached.',
    'step.fileInodeRead':
      'Disk read: the file’s inode {ino} — size {size} bytes and the block pointers.',
    'step.perm': 'Permission check against the inode’s mode and the caller’s identity.',
    'step.tables':
      'Create a system-wide open-file entry (offset 0, pointer to the inode) and the lowest free descriptor in the process table.',
    'step.openDone': 'open() returns fd {fd}. Total disk reads so far: {reads}.',
    'step.readStart': 'The program calls read(fd {fd}, buf, {n}).',
    'step.map':
      'Offset {off} is in logical block {k}; the inode’s pointer says that is disk block {block}.',
    'step.dataHit': 'Data block {block} is in the buffer cache: no disk access.',
    'step.dataRead': 'Disk read: data block {block}.',
    'step.copy': 'Copy {n} bytes to the user buffer and advance the file offset to {off}.',
    'step.readDone': 'read() returns {n}. Total disk reads for the whole open + read: {reads}.',
    'scenario.label': 'Cache state',
    'scenario.cold': 'Cold caches',
    'scenario.dcache': 'Path cached, data not',
    'scenario.hot': 'Everything cached',
    'phase.title': 'Stages',
    'phase.syscall': 'System call',
    'phase.lookup': 'Path lookup',
    'phase.open': 'Inode and tables',
    'phase.read': 'Read data',
    'phase.return': 'Return',
    'stage.path': 'Path',
    'stage.reads': 'Disk reads',
    'stage.dcache': 'Directory cache',
    'stage.buffers': 'Buffer cache',
    'stage.fd': 'Descriptor',
    'stage.offset': 'Offset',
    'stage.none': 'empty',
    'stage.disk': 'Disk (not cached)',
  },
  'zh-TW': {
    'step.init':
      '目標：開啟 {path} 並讀取 100 位元組。磁碟區的區塊是 4 KiB，根目錄是 inode 2。我們會計算每一次磁碟讀取。',
    'step.syscall': '程式呼叫 open("{path}")。核心開始走訪路徑。',
    'step.start':
      '路徑解析從根目錄（inode {ino}）開始。每個路徑元件都需要該目錄的 inode 與它的其中一個資料區塊。',
    'step.dentryHit': '目錄快取已經知道「{name}」→ inode {ino}：這個元件完全不需要目錄 I/O。',
    'step.dirInodeHit': '目錄 {name} 的 inode {ino} 在快取中。',
    'step.dirInodeRead':
      '磁碟讀取：載入目錄 {name} 的 inode（inode {ino}），找出它的項目放在哪裡。',
    'step.dirBlockHit': '目錄區塊 {block} 在快取中。',
    'step.dirBlockRead': '磁碟讀取：目錄區塊 {block}，在其中搜尋「{name}」。',
    'step.found': '找到「{name}」→ inode {ino}。這筆項目會放進目錄快取，供下次使用。',
    'step.fileInodeStart': '最後一個元件是檔案本身。核心需要它的 inode {ino}。',
    'step.fileInodeHit': '檔案的 inode 在快取中。',
    'step.fileInodeRead': '磁碟讀取：檔案的 inode {ino}，其中有大小 {size} 位元組與區塊指標。',
    'step.perm': '依 inode 的模式與呼叫者的身分檢查權限。',
    'step.tables':
      '建立系統層開啟檔案項目（位移量 0、指向 inode），並在行程表中取最小的空閒描述子。',
    'step.openDone': 'open() 回傳 fd {fd}。到目前為止共 {reads} 次磁碟讀取。',
    'step.readStart': '程式呼叫 read(fd {fd}, buf, {n})。',
    'step.map': '位移量 {off} 位於邏輯區塊 {k}；inode 的指標指出那是磁碟區塊 {block}。',
    'step.dataHit': '資料區塊 {block} 在緩衝快取中：不必存取磁碟。',
    'step.dataRead': '磁碟讀取：資料區塊 {block}。',
    'step.copy': '把 {n} 位元組複製到使用者緩衝區，並把檔案位移量推進到 {off}。',
    'step.readDone': 'read() 回傳 {n}。整個 open + read 共 {reads} 次磁碟讀取。',
    'scenario.label': '快取狀態',
    'scenario.cold': '快取是冷的',
    'scenario.dcache': '路徑已快取、資料沒有',
    'scenario.hot': '全部都在快取裡',
    'phase.title': '階段',
    'phase.syscall': '系統呼叫',
    'phase.lookup': '路徑解析',
    'phase.open': 'Inode 與表格',
    'phase.read': '讀取資料',
    'phase.return': '返回',
    'stage.path': '路徑',
    'stage.reads': '磁碟讀取次數',
    'stage.dcache': '目錄快取',
    'stage.buffers': '緩衝快取',
    'stage.fd': '描述子',
    'stage.offset': '位移量',
    'stage.none': '空',
    'stage.disk': '磁碟（未快取）',
  },
});

export type StringKey = keyof (typeof strings)['en'];
