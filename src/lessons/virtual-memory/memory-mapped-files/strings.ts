import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.start':
      'A file of {pages} pages sits on disk (every page at version 1). The kernel keeps at most one copy of each page in the shared page cache. Neither process has mapped it yet. Step through the operations.',
    'step.done': 'No more operations.',
    'step.mapShared':
      'mmap(MAP_SHARED) in {pid}: the kernel only records that these {n} virtual pages stand for the file. No page is read and no page-table entry is filled in yet.',
    'step.mapShared.one':
      'mmap(MAP_SHARED) in {pid}: the kernel only records that this 1 virtual page stands for the file. No page is read and no page-table entry is filled in yet.',
    'step.mapPrivate':
      'mmap(MAP_PRIVATE) in {pid}: again only a record, no I/O. Stores through this mapping will never reach the file; they go to private copies.',
    'step.ignoreMap': '{pid} already has the file mapped, so this mmap is ignored.',
    'step.unmap':
      'munmap in {pid}: its page-table entries are dropped and {n} private copies freed. Pages in the page cache stay (they may be dirty or useful to someone else).',
    'step.unmap.one':
      'munmap in {pid}: its page-table entries are dropped and 1 private copy freed. Pages in the page cache stay (they may be dirty or useful to someone else).',
    'step.ignoreUnmap': '{pid} has nothing mapped, so this munmap is ignored.',
    'step.accessR': '{pid} reads from virtual page {p} of the mapping, as if it were memory.',
    'step.accessW': '{pid} stores to virtual page {p} of the mapping, as if it were memory.',
    'step.segv':
      '{pid} has no mapping: the MMU finds no valid PTE and traps, and the kernel finds no region for the address, so the access is an error (SIGSEGV).',
    'step.okR':
      'The entry already maps page {p} to frame {f}: the load completes at memory speed and sees version {v}. No fault, no system call.',
    'step.okW':
      'The entry is writable: the store to page {p} lands in frame {f} (now version {v}) with no kernel involvement.',
    'step.majorFault':
      'The entry for page {p} is empty and the page is not in the page cache either: a major page fault.',
    'step.minorFault':
      'The entry for page {p} is empty but the page is already in the page cache (frame {f}): a minor fault. No disk I/O is needed, only the entry must be filled in.',
    'step.load':
      'The kernel reads file page {p} from disk into free frame {f} (version {v}) and inserts it into the page cache. This is the only slow step.',
    'step.mapRead':
      'The entry now points to cache frame {f}, read-only (so that a later store can be noticed). The load restarts and sees version {v}.',
    'step.mapWriteShared':
      'Shared mapping: the entry points straight to cache frame {f} and is writable. The kernel marks the page dirty; the store makes it version {v}, and every process that maps it can see this.',
    'step.mapWritePrivate':
      'Private mapping: the kernel does not let the store reach the shared cache page. It copies frame {from} into a new private frame {f}; the store makes that copy version {v}. Only {pid} sees it.',
    'step.wpShared':
      'The page is mapped, but read-only, and the access is a store: a write-protection fault. The mapping is shared, so the kernel only needs to track that the page is modified.',
    'step.wpDone':
      'The kernel marks cache frame {f} dirty and makes the entry writable; the store restarts and makes version {v}. Later stores to this page cost nothing until the next msync.',
    'step.wpPrivate':
      'The entry points to the shared cache frame {f}, read-only, and the access is a store: a write-protection fault for a private mapping.',
    'step.privCopy':
      'The kernel copies frame {from} to a new private frame {f} and repoints the entry (writable). The store makes the copy version {v}. The file and other processes are unaffected.',
    'step.sync':
      'msync: {n} dirty cache pages are written to disk, and shared entries are write-protected again so the next store marks the page dirty once more.',
    'step.sync.one':
      'msync: 1 dirty cache page is written to disk, and shared entries are write-protected again so the next store marks the page dirty once more.',
    'step.syncClean':
      'msync: no dirty page, so nothing is written. Shared entries are write-protected again anyway.',
    'step.sysRead':
      '{pid} calls read() for file page {p}: a system call (a trap into the kernel), with no mapping involved.',
    'step.sysWrite':
      '{pid} calls write() for file page {p}: a system call. The kernel updates the page cache, the same copy that mappings use.',
    'step.cacheMiss': 'File page {p} is not in the page cache: it has to be read from disk first.',
    'step.copyOut':
      'The kernel copies the page from cache frame {f} (version {v}) into the caller’s buffer: one more copy than a mapped access needs, and the syscall cost is paid on every call.',
    'step.copyIn':
      'The kernel copies the caller’s buffer into cache frame {f}, making it version {v}, and marks it dirty. Processes that map this page see the new data at once.',
    'diagram.label':
      'Page tables of processes A and B, the page cache, the file on disk and private copies.',
    'pt.title': 'Mapping of {pid}',
    'pt.none': 'nothing mapped',
    'pt.mode.shared': 'MAP_SHARED',
    'pt.mode.private': 'MAP_PRIVATE',
    'pt.page': 'Page',
    'pt.target': 'Points to',
    'pt.perm': 'Perm',
    'pt.empty': 'empty',
    'pt.cache': 'cache frame {f}',
    'pt.private': 'private frame {f}',
    'pt.rw': 'rw',
    'pt.ro': 'ro',
    'pt.fault': 'FAULT',
    'file.title': 'File page · page cache · disk',
    'file.page': 'Page',
    'file.cache': 'Cache',
    'file.disk': 'Disk',
    'file.notCached': 'not cached',
    'file.dirty': 'dirty',
    'file.clean': 'clean',
    'file.private': 'private copies',
    'file.privateItem': 'process {owner}, page {p} in frame {f}, version {v}',
    'seen.read': '{pid} read page {p} and saw version v{v}.',
    'seen.write': '{pid} wrote page {p}: the copy it wrote now holds version v{v}.',
    'st.major': 'Major faults',
    'st.minor': 'Minor faults',
    'st.reads': 'Disk reads',
    'st.writes': 'Disk writes',
    'st.syscalls': 'System calls',
    'st.copies': 'read()/write() buffer copies',
    'st.cow': 'Private page copies',
    'preset.label': 'Examples',
    'in.ops':
      'Operations (max {max}): map A shared · unmap A · B:W:1 · read A 2 · write B 0 · msync',
    'in.apply': 'Apply',
  },
  'zh-TW': {
    'step.start':
      '磁碟上有一個 {pages} 頁的檔案（每頁都是版本 1）。核心在共享的 page cache 中，每一頁最多只保留一份。兩個行程都還沒有映射它。請逐步執行各項操作。', // term-ok: quantifier 頁 (a file of {pages} pages)
    'step.done': '沒有更多操作了。',
    'step.mapShared':
      '{pid} 呼叫 mmap(MAP_SHARED)：核心只是記下這 {n} 個 virtual page 代表那個檔案。不會讀任何 page，page-table entry 也還沒填。',
    'step.mapPrivate':
      '{pid} 呼叫 mmap(MAP_PRIVATE)：同樣只是記錄，沒有任何 I/O。透過這個映射做的寫入永遠不會到達檔案，而是寫進私有副本。',
    'step.ignoreMap': '{pid} 已經映射了這個檔案，所以這次 mmap 被忽略。',
    'step.unmap':
      '{pid} 呼叫 munmap：它的 page-table entry 被清掉，{n} 個私有副本被釋放。page cache 中的 page 會留下來（可能是 dirty page，或別的行程用得到）。',
    'step.ignoreUnmap': '{pid} 沒有任何映射，所以這次 munmap 被忽略。',
    'step.accessR': '{pid} 讀取映射的 virtual page {p}，就像讀記憶體一樣。',
    'step.accessW': '{pid} 寫入映射的 virtual page {p}，就像寫記憶體一樣。',
    'step.segv':
      '{pid} 沒有映射：MMU 找不到有效的 PTE 而陷入核心，核心也找不到涵蓋這個位址的區域，所以這次存取是錯誤（SIGSEGV）。',
    'step.okR':
      '項目已把 page {p} 映射到 frame {f}：載入以記憶體速度完成，看到版本 {v}。沒有 page fault，也沒有系統呼叫。',
    'step.okW':
      '項目可寫：對 page {p} 的寫入直接落在 frame {f}（變成版本 {v}），完全不需要核心介入。',
    'step.majorFault':
      'page {p} 的項目是空的，page cache 裡也沒有這一頁：發生主要 page fault（major fault）。',
    'step.minorFault':
      'page {p} 的項目是空的，但 page cache 裡已有這一頁（frame {f}）：發生次要 page fault（minor fault）。不需要磁碟 I/O，只要填好項目。',
    'step.load':
      '核心把檔案第 {p} 頁從磁碟讀進 free frame {f}（版本 {v}），並放入 page cache。這是唯一很慢的一步。',
    'step.mapRead':
      '項目現在指向快取 frame {f}，且為唯讀（之後若有寫入才察覺得到）。載入重新執行，看到版本 {v}。',
    'step.mapWriteShared':
      '共享映射：項目直接指向快取 frame {f} 且可寫。核心把該頁標為 dirty page；寫入使它變成版本 {v}，所有映射這一頁的行程都看得到。',
    'step.mapWritePrivate':
      '私有映射：核心不讓寫入碰到共享的快取 page。它把 frame {from} 複製到新的私有 frame {f}；寫入使這份副本成為版本 {v}，只有 {pid} 看得到。',
    'step.wpShared':
      '這一頁已映射但為唯讀，而這次存取是寫入：發生寫入保護錯誤。這是共享映射，核心只需記錄該頁被修改了。',
    'step.wpDone':
      '核心把快取 frame {f} 標為 dirty page，並讓項目可寫；寫入重新執行，結果是版本 {v}。在下一次 msync 之前，對這一頁的後續寫入都不需要成本。',
    'step.wpPrivate':
      '項目指向共享的快取 frame {f}，唯讀，而這次存取是寫入：這是私有映射的寫入保護錯誤。',
    'step.privCopy':
      '核心把 frame {from} 複製到新的私有 frame {f}，並讓項目改指向它（可寫）。寫入使副本成為版本 {v}。檔案與其他行程不受影響。',
    'step.sync':
      'msync：快取中的 {n} 個 dirty page 被寫回磁碟，共享項目再次被寫入保護，所以下一次寫入會再把該頁標為 dirty page。',
    'step.syncClean': 'msync：沒有 dirty page，所以不寫任何東西。共享項目仍會被再次寫入保護。',
    'step.sysRead': '{pid} 對檔案第 {p} 頁呼叫 read()：這是系統呼叫（陷入核心），完全沒用到映射。',
    'step.sysWrite':
      '{pid} 對檔案第 {p} 頁呼叫 write()：這是系統呼叫。核心更新 page cache，也就是映射所使用的同一份副本。',
    'step.cacheMiss': '檔案第 {p} 頁不在 page cache 中：必須先從磁碟讀入。',
    'step.copyOut':
      '核心把快取 frame {f}（版本 {v}）的內容複製到呼叫者的緩衝區：比映射存取多一次複製，而且每次呼叫都要付出系統呼叫的成本。',
    'step.copyIn':
      '核心把呼叫者緩衝區的內容複製進快取 frame {f}，使它成為版本 {v}，並標為 dirty page。映射這一頁的行程立刻就看到新資料。',
    'diagram.label': '行程 A、B 的 page table、page cache、磁碟上的檔案與私有副本。',
    'pt.title': '{pid} 的映射',
    'pt.none': '沒有映射',
    'pt.mode.shared': 'MAP_SHARED',
    'pt.mode.private': 'MAP_PRIVATE',
    'pt.page': 'Page',
    'pt.target': '指向',
    'pt.perm': '權限',
    'pt.empty': '空',
    'pt.cache': '快取 frame {f}',
    'pt.private': '私有 frame {f}',
    'pt.rw': 'rw',
    'pt.ro': 'ro',
    'pt.fault': 'Page fault',
    'file.title': '檔案 page · page cache · 磁碟',
    'file.page': 'Page',
    'file.cache': '快取',
    'file.disk': '磁碟',
    'file.notCached': '不在快取',
    'file.dirty': '髒',
    'file.clean': '乾淨',
    'file.private': '私有副本',
    'file.privateItem': '行程 {owner} 的第 {p} 頁在 frame {f}，版本 {v}',
    'seen.read': '{pid} 讀取第 {p} 頁，看到的版本是 v{v}。',
    'seen.write': '{pid} 寫入第 {p} 頁：它寫入的那一份現在是版本 v{v}。',
    'st.major': '主要 page fault',
    'st.minor': '次要 page fault',
    'st.reads': '磁碟讀取',
    'st.writes': '磁碟寫入',
    'st.syscalls': '系統呼叫',
    'st.copies': 'read()／write() 緩衝區複製',
    'st.cow': '私有 page 複製',
    'preset.label': '範例',
    'in.ops':
      '操作（最多 {max} 個）：map A shared · unmap A · B:W:1 · read A 2 · write B 0 · msync',
    'in.apply': '套用',
  },
});

export type StringKey = keyof (typeof strings)['en'];
