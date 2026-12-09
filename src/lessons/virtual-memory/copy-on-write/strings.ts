import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.start':
      'A has {pages} pages: 0–1 code (read-only), 2–3 data (read/write) and 4–5 heap that has not been touched yet. Memory has {frames} frames, each with a reference count. Step through the operations.',
    'step.done': 'No more operations.',
    'step.fork':
      'fork: the child gets a copy of the page table, not of the pages. Mapped pages now shared: {shared}. Data pages, now (or still) read-only and flagged copy-on-write in both processes: {cow}. Code pages, read-only already: {code}. Reference counts go up; no page is copied.',
    'step.ignoreFork':
      'fork is ignored: it needs a live parent and no child yet (this simulator has one child at most).',
    'step.ignoreProc': 'Process {pid} does not exist at this point, so the operation is ignored.',
    'step.exit':
      'Process {pid} exits and drops its page-table entries. Reference counts go down; frames whose count reaches zero are freed ({freed}).',
    'step.accessR': 'Process {pid} reads page {p}.',
    'step.accessW': 'Process {pid} writes page {p}.',
    'step.okR': 'The entry maps page {p} to frame {f} and the read completes. No fault.',
    'step.okW': 'The entry is writable: the write to page {p} completes in frame {f}. No fault.',
    'step.zeroFault':
      'Page {p} has no frame yet (an anonymous heap page that was never touched): page fault.',
    'step.zeroFill':
      'Zero-fill-on-demand: the kernel takes a free frame, fills it with zeros and maps it writable for {pid}. Nothing was read from disk. The access is then retried.',
    'step.cowFault':
      'The page is mapped read-only (frame {f}, reference count {n}) and the access is a write: protection fault. The kernel checks its flag.',
    'step.segv':
      'The page is not flagged copy-on-write: it is genuinely read-only (code). This is a real violation: {pid} gets SIGSEGV. Nothing is copied.',
    'step.killed':
      'SIGSEGV’s default action terminates {pid}: its page-table entries are dropped, and frames whose reference count reaches zero are freed (frames freed: {freed}).',
    'step.copy':
      'The frame is still shared, so the kernel copies it: a new frame {f} receives the contents, {pid}’s entry for page {p} now points to it and is writable. The old frame {from} keeps reference count {n}.',
    'step.reuse':
      'The reference count of frame {f} is 1: the other process has already copied or exited, so {pid} is the last owner. No copy is needed; the entry just becomes writable again.',
    'step.restart': 'The write is retried and now succeeds.',
    'step.oom':
      'No free frame is left: the kernel would have to reclaim memory. This access stops here; the simulator moves on to the next operation.',
    'diagram.label':
      'Page tables of processes A and B and the physical frames with their reference counts.',
    'pt.title': 'Page table of {pid}',
    'pt.none': 'does not exist',
    'pt.page': 'Page',
    'pt.frame': 'Frame',
    'pt.perm': 'Perm',
    'pt.rw': 'rw',
    'pt.ro': 'ro',
    'pt.cow': 'copy-on-write',
    'pt.untouched': 'not mapped',
    'mem.title': 'Physical frames (reference count)',
    'mem.free': 'free',
    'mem.shared': 'shared',
    'mem.source': 'copy source',
    'mem.new': 'new frame',
    'pt.segv': 'SIGSEGV',
    'st.faults': 'Page faults',
    'st.copies': 'Pages copied',
    'st.zero': 'Zero-filled pages',
    'st.used': 'Frames in use',
    'st.eager': 'An eager fork would have copied',
    'preset.label': 'Example',
    'in.ops': 'Operations: fork, exit A|B, or process:R|W:page, e.g. B:W:2 (up to {max})',
    'in.apply': 'Apply',
    'mark.fork': 'fork',
    'mark.zero': 'Zero fault',
    'mark.cow': 'COW fault',
    'mark.copy': 'Copy page',
    'predict.q': 'Process {pid} {rw} page {p}. What happens next?',
    'predict.read': 'reads',
    'predict.write': 'writes',
    'predict.ok': 'Completes directly (no fault)',
    'predict.zero': 'Page fault (not present) → allocate zero-filled frame',
    'predict.cow': 'Page fault (write to read-only) → copy-on-write / make writable',
    'predict.segv': 'Page fault (write to read-only) → SIGSEGV (process killed)',
  },
  'zh-TW': {
    'step.start':
      'A 有 {pages} 個 page：0–1 是程式碼（唯讀）、2–3 是資料（可讀寫）、4–5 是還沒碰過的 heap。記憶體有 {frames} 個 frame，每個都有參照計數。逐步執行各項操作。',
    'step.done': '沒有更多操作了。',
    'step.fork':
      'fork：子行程得到 page table 的副本，而不是 page 的副本。現在有 {shared} 個已映射的 page 被共用；其中 {cow} 個資料 page 在兩個行程中都設為（或維持）唯讀並標上寫入時複製，{code} 個程式碼 page 本來就是唯讀。參照計數增加；沒有任何 page 被複製。',
    'step.ignoreFork': 'fork 被忽略：需要存活的父行程，且還沒有子行程（本模擬器最多一個子行程）。',
    'step.ignoreProc': '行程 {pid} 此時並不存在，所以這項操作被忽略。',
    'step.exit':
      '行程 {pid} 結束並放棄它的 page-table entry。參照計數減少；有 {freed} 個 frame 降到零而被釋放。',
    'step.accessR': '行程 {pid} 讀取 page {p}。',
    'step.accessW': '行程 {pid} 寫入 page {p}。',
    'step.okR': '項目把 page {p} 映射到 frame {f}，讀取完成。沒有錯誤。',
    'step.okW': '項目可寫：對 page {p} 的寫入在 frame {f} 完成。沒有錯誤。',
    'step.zeroFault': 'page {p} 還沒有 frame（從未碰過的匿名 heap page）：page fault。',
    'step.zeroFill':
      '需求填零：核心取一個 free frame，填滿 0，並以可寫方式映射給 {pid}。完全沒有從磁碟讀取。然後重試存取。',
    'step.cowFault':
      '該 page 以唯讀方式映射（frame {f}，參照計數 {n}），而存取是寫入：保護錯誤。核心檢查它的旗標。',
    'step.segv':
      '該 page 沒有標上寫入時複製：它真的是唯讀（程式碼）。這是真正的違規：{pid} 收到 SIGSEGV。沒有任何複製。',
    'step.killed':
      'SIGSEGV 的預設動作終止了 {pid}：它的 page-table entry 被放棄，參照計數降到零的 frame 被釋放（{freed} 個）。',
    'step.copy':
      'frame 仍被共用，所以核心複製它：新 frame {f} 接收內容，{pid} 的 page {p} 項目現在指向它並可寫。舊 frame {from} 的參照計數剩下 {n}。',
    'step.reuse':
      'frame {f} 的參照計數是 1：另一個行程已經複製過或已結束，所以 {pid} 是最後的擁有者。不需要複製；項目只是重新變成可寫。',
    'step.restart': '重試寫入，這次成功了。',
    'step.oom':
      '沒有 free frame 了：核心得回收記憶體。這次存取就此停住，模擬器接著處理下一個操作。',
    'diagram.label': '行程 A 與 B 的 page table，以及各個 frame 和它們的參照計數。',
    'pt.title': '{pid} 的 page table',
    'pt.none': '不存在',
    'pt.page': 'Page',
    'pt.frame': 'Frame',
    'pt.perm': '權限',
    'pt.rw': 'rw',
    'pt.ro': 'ro',
    'pt.cow': '寫入時複製',
    'pt.untouched': '未映射',
    'mem.title': 'Frame（參照計數）',
    'mem.free': '空閒',
    'mem.shared': '共享',
    'mem.source': '複製來源',
    'mem.new': '新 frame',
    'pt.segv': 'SIGSEGV',
    'st.faults': 'Page fault 次數',
    'st.copies': '已複製的 page',
    'st.zero': '已填零的 page',
    'st.used': '使用中的 frame',
    'st.eager': '立即複製的 fork 會複製',
    'preset.label': '範例',
    'in.ops': '操作：fork、exit A|B，或「行程:R|W:page」，例如 B:W:2（最多 {max} 項）',
    'in.apply': '套用',
    'mark.fork': 'fork',
    'mark.zero': '填零錯誤',
    'mark.cow': '寫入時複製錯誤',
    'mark.copy': '複製 page',
    'predict.q': '行程 {pid}{rw} page {p}，接下來會發生什麼？',
    'predict.read': '讀取',
    'predict.write': '寫入',
    'predict.ok': '直接完成（無 page fault）',
    'predict.zero': 'Page fault（不存在）→ 配置填零 frame',
    'predict.cow': 'Page fault（寫入唯讀）→ 寫入時複製／轉為可寫',
    'predict.segv': 'Page fault（寫入唯讀）→ SIGSEGV（行程被終止）',
  },
});

export type StringKey = keyof (typeof strings)['en'];
