import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.single':
      'Single-level directory: one directory holds every file of every user. Simple, but all names must be unique.',
    'init.two':
      'Two-level directory: a master directory lists one user directory per user, and each user directory holds that user’s files. Names only need to be unique per user.',
    'init.tree':
      'Tree-structured directory: directories can contain directories to any depth. Every file has exactly one parent, hence exactly one absolute path.',
    'init.acyclic':
      'Acyclic-graph directory: a file or directory may have several names (links), so it can be shared — but cycles are forbidden.',
    'init.general':
      'General-graph directory: any link is allowed, including links that form a cycle. Cycles make traversal and deletion tricky.',
    'step.mkdir': 'mkdir {path}: a new directory entry is added to its parent.',
    'step.create': 'create {path}: a new file with link count 1.',
    'step.link':
      'link {path} → {target}: a second name for the same file or directory. Its link count is now {n}.',
    'step.cd': 'cd {path}: the current directory changes. Relative paths start here from now on.',
    'step.lookupAbs':
      'Resolve the absolute path {path}: start at the root and look up each name in the directory reached so far ({n} lookups).',
    'step.lookupAbs.one':
      'Resolve the absolute path {path}: start at the root and look up its one name there (1 lookup).',
    'step.lookupRel':
      'Resolve the relative path {path}: start at the current directory instead of the root ({n} lookups).',
    'step.lookupRel.one':
      'Resolve the relative path {path}: start at the current directory instead of the root (1 lookup).',
    'step.notFound': 'Cannot resolve {path}: a name was not found after {n} steps.',
    'step.notFound.one': 'Cannot resolve {path}: a name was not found after 1 step.',
    'step.notDir': '{path} is not a directory, so cd fails.',
    'step.noSubdirs': 'Rejected: a single-level directory has no subdirectories.',
    'step.singleFlat': 'Rejected: a single-level directory has no places to nest files.',
    'step.badPath': 'Rejected: the path has no final name.',
    'step.noParent': 'Rejected: the parent directory of {path} does not exist.',
    'step.twoDepth':
      'Rejected: a two-level directory has user directories only directly under the master directory, and they hold files, not further directories.',
    'step.twoFileDepth':
      'Rejected: in a two-level directory, files must live inside a user directory, not in the master directory.',
    'step.nameClash':
      'Rejected: {path} already exists. In a single-level directory every name must be unique across ALL users — the naming problem.',
    'step.exists': 'Rejected: {path} already exists in that directory.',
    'step.noLinks':
      'Rejected: this structure gives every file exactly one name, so sharing a file means copying it.',
    'step.cycle':
      'Rejected: linking {path} → {target} would create a cycle, because {target} already contains the place of the link.',
    'step.notEmpty':
      'Rejected: the directory is not empty. Delete its contents first (rmdir semantics).',
    'step.full': 'The demo limit on nodes is reached.',
    'step.rmFreed': 'rm {path}: that was the last name, so the file or directory is freed.',
    'step.rmKept': 'rm {path}: only this name is removed; {n} other names keep the file alive.',
    'step.rmKept.one': 'rm {path}: only this name is removed; 1 other name keeps the file alive.',
    'step.rmLeak':
      'rm {path}: the name is gone, but the cycle still references the directory, so its link count never reaches 0. {n} nodes are now unreachable but not freed — a leak.',
    'step.rmLeak.one':
      'rm {path}: the name is gone, but the cycle still references the directory, so its link count never reaches 0. 1 node is now unreachable but not freed — a leak.',
    'step.gc':
      'Garbage collection: mark everything reachable from the root, then sweep the rest. {n} unreachable nodes are freed.',
    'step.gc.one':
      'Garbage collection: mark everything reachable from the root, then sweep the rest. 1 unreachable node is freed.',
    'step.gcNone': 'Garbage collection: everything is reachable, so nothing is freed.',
    'structure.label': 'Directory structure',
    'structure.single': 'Single-level',
    'structure.two': 'Two-level',
    'structure.tree': 'Tree',
    'structure.acyclic': 'Acyclic graph',
    'structure.general': 'General graph',
    'tree.title': 'Directory contents',
    'tree.cwd': 'current directory',
    'tree.linkCount': 'links: {n}',
    'tree.again': 'already shown above',
    'tree.unreachable': 'Unreachable but not freed',
    'tree.root': '/ (root)',
    'tree.empty': '(empty)',
    'panel.compare': 'Comparison',
    'cmp.structure': 'Structure',
    'cmp.names': 'Naming',
    'cmp.share': 'Sharing',
    'cmp.delete': 'Deletion',
    'cmp.single': 'single-level',
    'cmp.single.names': 'globally unique names',
    'cmp.single.share': 'none; no grouping',
    'cmp.single.delete': 'trivial',
    'cmp.two': 'two-level',
    'cmp.two.names': 'unique per user',
    'cmp.two.share': 'only by path into another user’s directory',
    'cmp.two.delete': 'trivial',
    'cmp.tree': 'tree',
    'cmp.tree.names': 'unique per directory; paths',
    'cmp.tree.share': 'only by copying',
    'cmp.tree.delete': 'rmdir only when empty',
    'cmp.acyclic': 'acyclic graph',
    'cmp.acyclic.names': 'a file can have several names',
    'cmp.acyclic.share': 'links',
    'cmp.acyclic.delete': 'link count',
    'cmp.general': 'general graph',
    'cmp.general.names': 'several names, cycles',
    'cmp.general.share': 'links',
    'cmp.general.delete': 'garbage collection',
  },
  'zh-TW': {
    'init.single': '單層目錄：一個目錄存放所有使用者的所有檔案。簡單，但所有名稱都必須唯一。',
    'init.two':
      '兩層目錄：主目錄為每位使用者列出一個使用者目錄，每個使用者目錄存放該使用者的檔案。名稱只需要在各使用者內唯一。',
    'init.tree':
      '樹狀目錄：目錄可以包含目錄，深度不限。每個檔案恰好有一個父目錄，因此恰好有一條絕對路徑。',
    'init.acyclic':
      '無環圖目錄：一個檔案或目錄可以有多個名稱（連結），因此可以被共享，但不允許出現環。',
    'init.general': '一般圖目錄：允許任何連結，包括形成環的連結。環使走訪與刪除變得棘手。',
    'step.mkdir': 'mkdir {path}：在父目錄中新增一個目錄項目。',
    'step.create': 'create {path}：建立連結數為 1 的新檔案。',
    'step.link': 'link {path} → {target}：同一個檔案或目錄的第二個名稱，連結數現在是 {n}。',
    'step.cd': 'cd {path}：目前目錄改變，之後的相對路徑都從這裡開始。',
    'step.lookupAbs':
      '解析絕對路徑 {path}：從根目錄開始，在目前走到的目錄中逐一查找每個名稱（共 {n} 次查找）。',
    'step.lookupRel': '解析相對路徑 {path}：從目前目錄而不是根目錄開始（共 {n} 次查找）。',
    'step.notFound': '無法解析 {path}：走了 {n} 步之後找不到某個名稱。',
    'step.notDir': '{path} 不是目錄，所以 cd 失敗。',
    'step.noSubdirs': '拒絕：單層目錄沒有子目錄。',
    'step.singleFlat': '拒絕：單層目錄沒有可以巢狀放置檔案的地方。',
    'step.badPath': '拒絕：路徑沒有最後的名稱。',
    'step.noParent': '拒絕：{path} 的父目錄不存在。',
    'step.twoDepth':
      '拒絕：兩層目錄中，使用者目錄只能直接放在主目錄之下，而且裡面只能放檔案，不能再有子目錄。',
    'step.twoFileDepth': '拒絕：兩層目錄中，檔案必須放在使用者目錄內，不能放在主目錄。',
    'step.nameClash':
      '拒絕：{path} 已經存在。單層目錄中，名稱必須在「所有」使用者之間唯一，這就是命名問題。',
    'step.exists': '拒絕：那個目錄中已經有 {path}。',
    'step.noLinks': '拒絕：這種結構中每個檔案只有一個名稱，要共享檔案就只能複製。',
    'step.cycle':
      '拒絕：連結 {path} → {target} 會形成環，因為 {target} 已經包含這個連結所在的位置。',
    'step.notEmpty': '拒絕：目錄不是空的。請先刪除裡面的內容（rmdir 的語意）。',
    'step.full': '已達到示範的節點數量上限。',
    'step.rmFreed': 'rm {path}：這是最後一個名稱，所以檔案或目錄被釋放。',
    'step.rmKept': 'rm {path}：只移除這個名稱；還有 {n} 個其他名稱讓檔案繼續存在。',
    'step.rmLeak':
      'rm {path}：名稱不見了，但環仍然參照這個目錄，所以它的連結數永遠不會降到 0。現在有 {n} 個節點無法到達卻沒有被釋放：發生了洩漏。',
    'step.gc': '垃圾回收：標記所有從根目錄可到達的節點，再清除其餘的。{n} 個無法到達的節點被釋放。',
    'step.gcNone': '垃圾回收：所有節點都可以到達，所以沒有東西被釋放。',
    'structure.label': '目錄結構',
    'structure.single': '單層',
    'structure.two': '兩層',
    'structure.tree': '樹狀',
    'structure.acyclic': '無環圖',
    'structure.general': '一般圖',
    'tree.title': '目錄內容',
    'tree.cwd': '目前目錄',
    'tree.linkCount': '連結數：{n}',
    'tree.again': '已在上方顯示過',
    'tree.unreachable': '無法到達但尚未釋放',
    'tree.root': '/（根目錄）',
    'tree.empty': '（空）',
    'panel.compare': '比較',
    'cmp.structure': '結構',
    'cmp.names': '命名',
    'cmp.share': '共享',
    'cmp.delete': '刪除',
    'cmp.single': '單層',
    'cmp.single.names': '名稱全域唯一',
    'cmp.single.share': '無；不能分組',
    'cmp.single.delete': '很簡單',
    'cmp.two': '兩層',
    'cmp.two.names': '每位使用者內唯一',
    'cmp.two.share': '只能用路徑進入別人的目錄',
    'cmp.two.delete': '很簡單',
    'cmp.tree': '樹狀',
    'cmp.tree.names': '每個目錄內唯一；用路徑',
    'cmp.tree.share': '只能複製',
    'cmp.tree.delete': '目錄為空才能 rmdir',
    'cmp.acyclic': '無環圖',
    'cmp.acyclic.names': '一個檔案可以有多個名稱',
    'cmp.acyclic.share': '連結',
    'cmp.acyclic.delete': '連結數',
    'cmp.general': '一般圖',
    'cmp.general.names': '多個名稱，可能有環',
    'cmp.general.share': '連結',
    'cmp.general.delete': '垃圾回收',
  },
});

export type StringKey = keyof (typeof strings)['en'];
