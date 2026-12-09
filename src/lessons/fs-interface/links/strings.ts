import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'An empty directory. Use the buttons to create files and links; new names are picked automatically (a, b, c, …).',
    'step.create': 'create: new file {name} with a new inode #{ino}. The inode’s link count is 1.',
    'step.createRevive':
      'create: new file {name} with a new inode #{ino}. The inode’s link count is 1. Every symbolic link that led to the name {name} (directly or through other links) and was dangling now works again: a symbolic link names a path, so whatever file appears at that path is what it reaches.',
    'step.ln':
      'ln {src} {name}: a new directory entry {name} pointing at the SAME inode #{ino}. Link count is now {n}; every name is equal — none is the “original”.',
    'step.lnRevive':
      'ln {src} {name}: a new directory entry {name} pointing at the SAME inode #{ino}. Link count is now {n}; every name is equal — none is the “original”. Every symbolic link that led to the name {name} (directly or through other links) and was dangling now works again: a symbolic link names a path, so whatever file appears at that path is what it reaches.',
    'step.lnSym':
      'This demo hard-links regular files only. {src} is a symbolic link; ln -s makes another symbolic link. (On Linux, ln without -L would hard-link the symbolic link itself: a second name for the link, not for its target.)',
    'step.lns':
      'ln -s {src} {name}: {name} is a new small file whose content is the PATH “{src}”. Nothing checks that the target exists and the target’s link count does not change.',
    'step.lnsRevive':
      'ln -s {src} {name}: {name} is a new small file whose content is the PATH “{src}”. Nothing checks that the target exists and the target’s link count does not change. Every symbolic link that led to the name {name} (directly or through other links) and was dangling now works again: a symbolic link names a path, so whatever file appears at that path is what it reaches.',
    'step.cp':
      'cp {src} {name}: a new inode #{ino} with its own copy of the data. Later writes to one do not show up in the other.',
    'step.cpRevive':
      'cp {src} {name}: a new inode #{ino} with its own copy of the data. Later writes to one do not show up in the other. Every symbolic link that led to the name {name} (directly or through other links) and was dangling now works again: a symbolic link names a path, so whatever file appears at that path is what it reaches.',
    'step.cpFail': 'cp {src} fails: following the link leads to no existing file.',
    'step.write':
      'write {src}: the data of inode #{ino} becomes version v{v}. Every one of its {n} hard link names — and every symbolic link pointing at one of them — sees v{v}.',
    'step.write.one':
      'write {src}: the data of inode #{ino} becomes version v{v}. Its only hard link name — and every symbolic link pointing at it — sees v{v}.',
    'step.writeCreate':
      'write {src}: the link dangles, but this open() has O_CREAT, so the kernel follows the link and creates “{missing}” (new inode #{ino}, data v1); the link works again. Without O_CREAT (or for a read) open() fails with ENOENT; O_NOFOLLOW refuses to follow the link; and Linux with fs.protected_symlinks refuses to follow it in a sticky world-writable directory such as /tmp when the link is owned by neither the caller nor the directory’s owner.',
    'step.writeLoop':
      'write {src} fails with ELOOP: symbolic links lead back to each other, so opening the path never reaches a file.',
    'step.cpLoop': 'cp {src} fails with ELOOP: following the links goes round in a loop.',
    'step.cat': 'cat {src}: the name maps to inode #{ino}; the data is v{v}.',
    'step.catSym':
      'cat {src}: {src} is a symbolic link; the kernel replaces it by its stored path and continues the lookup. It ends at inode #{ino}, data v{v}.',
    'step.catDangling':
      'cat {src} fails with ENOENT: following the chain of symbolic links reaches “{missing}”, which does not exist — a dangling link.',
    'step.catLoop':
      'cat {src} fails with ELOOP: symbolic links lead back to each other, so the kernel gives up after a fixed number of hops.',
    'step.mv':
      'mv {src} {name}: only the directory entry’s name changes; the inode and its link count are untouched. {n} symbolic links that led to the name {src} (directly or through other links) now dangle; hard links are unaffected.',
    'step.mv.one':
      'mv {src} {name}: only the directory entry’s name changes; the inode and its link count are untouched. 1 symbolic link that led to the name {src} (directly or through other links) now dangles; hard links are unaffected.',
    'step.mvRevive':
      'mv {src} {name}: only the directory entry’s name changes; the inode and its link count are untouched. {n} symbolic links that led to the name {src} (directly or through other links) now dangle; hard links are unaffected. Every symbolic link that led to the name {name} (directly or through other links) and was dangling now works again: a symbolic link names a path, so whatever file appears at that path is what it reaches.',
    'step.mvRevive.one':
      'mv {src} {name}: only the directory entry’s name changes; the inode and its link count are untouched. 1 symbolic link that led to the name {src} (directly or through other links) now dangles; hard links are unaffected. Every symbolic link that led to the name {name} (directly or through other links) and was dangling now works again: a symbolic link names a path, so whatever file appears at that path is what it reaches.',
    'step.mvStale':
      'mv {src} {name}: only the directory entry’s name changes; the inode and its link count are untouched. The symbolic links that stored the old name led nowhere already, so nothing changes for them; hard links are unaffected.',
    'step.mvStaleLoop':
      'mv {src} {name}: only the directory entry’s name changes; the inode and its link count are untouched. The symbolic links that stored the old name led nowhere already, so nothing changes for them; hard links are unaffected. But the renamed link’s path now leads back to itself, so following it fails with ELOOP.',
    'step.mvLoop':
      'mv {src} {name}: only the directory entry’s name changes; the inode and its link count are untouched, and no symbolic link pointed at the old name. But the renamed link’s path now leads back to itself, so following it fails with ELOOP.',
    'step.mvNoLinks':
      'mv {src} {name}: only the directory entry’s name changes; the inode and its link count are untouched, and no symbolic link pointed at the old name.',
    'step.mvNoLinksRevive':
      'mv {src} {name}: only the directory entry’s name changes; the inode and its link count are untouched, and no symbolic link pointed at the old name. Every symbolic link that led to the name {name} (directly or through other links) and was dangling now works again: a symbolic link names a path, so whatever file appears at that path is what it reaches.',
    'step.rmSym':
      'rm {src}: the symbolic link itself is deleted. Its target “{target}” is not affected.',
    'step.rmSymDangling':
      'rm {src}: the symbolic link itself is deleted. {n} other symbolic links led to the name {src} (directly or through other links), so they now dangle.',
    'step.rmSymDangling.one':
      'rm {src}: the symbolic link itself is deleted. 1 other symbolic link led to the name {src} (directly or through other links), so it now dangles.',
    'step.rmKeptDangling':
      'rm {src}: one name is removed; the inode’s link count is still {links}, so its data stays. But {n} symbolic links led to the name {src} (directly or through other links), and they now dangle even though the file still exists.',
    'step.rmKeptDangling.one':
      'rm {src}: one name is removed; the inode’s link count is still {links}, so its data stays. But 1 symbolic link led to the name {src} (directly or through other links), and it now dangles even though the file still exists.',
    'step.rmKept':
      'rm {src}: one name is removed; the inode still has {n} links, so its data stays.',
    'step.rmKept.one':
      'rm {src}: one name is removed; the inode still has 1 link, so its data stays.',
    'step.rmFreed':
      'rm {src}: that was the last link to inode #{ino}, so the inode and its data blocks are freed (assuming no process still has it open).',
    'step.rmFreedDangling':
      'rm {src}: the last link to inode #{ino} is gone and the data is freed. {n} symbolic links now point at a name that leads nowhere — they dangle, and the system does not remove them.',
    'step.rmFreedDangling.one':
      'rm {src}: the last link to inode #{ino} is gone and the data is freed. 1 symbolic link now points at a name that leads nowhere — it dangles, and the system does not remove it.',
    'step.nosrc': 'There is no entry named {src}.',
    'step.full': 'The directory has no free name left (a–h): remove something first.',
    'dir.title': 'Directory',
    'dir.empty': 'empty',
    'dir.hard': 'inode #{ino}',
    'dir.sym': '→ “{target}”',
    'dir.dangling': 'dangling',
    'svg.inode': 'inode #{ino}',
    'svg.inodeInfo': 'links {links} · version {v}',
    'dir.loop': 'loop (ELOOP)',
    'inode.title': 'Inodes',
    'inode.empty': 'none',
    'inode.detail': 'link count {links} · data v{version}',
    'result.title': 'Last cat',
    'result.ok': 'inode #{ino}, data v{version}',
    'result.dangling': 'ENOENT (dangling)',
    'result.loop': 'ELOOP (symbolic link loop)',
    'act.src': 'Entry',
    'act.create': 'create file',
    'act.ln': 'ln',
    'act.lns': 'ln -s',
    'act.cp': 'cp',
    'act.write': 'write',
    'act.cat': 'cat',
    'act.mv': 'mv',
    'act.rm': 'rm',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
    'panel.compare': 'Hard vs symbolic',
    'cmp.aspect': 'Aspect',
    'cmp.hard': 'Hard link',
    'cmp.sym': 'Symbolic link',
    'cmp.is': 'What it is',
    'cmp.is.h': 'another directory entry for the same inode',
    'cmp.is.s': 'a separate small file that stores a path',
    'cmp.target': 'If the target is removed',
    'cmp.target.h': 'nothing happens; data lives until the last link goes',
    'cmp.target.s': 'the link dangles',
    'cmp.cross': 'Across file systems',
    'cmp.cross.h': 'impossible (inode numbers are per file system)',
    'cmp.cross.s': 'possible',
    'cmp.dir': 'To directories',
    'cmp.dir.h': 'not allowed, even for root, on Linux (avoids cycles)',
    'cmp.dir.s': 'allowed',
    'cmp.rename': 'If the target is renamed',
    'cmp.rename.h': 'still works',
    'cmp.rename.s': 'dangles',
  },
  'zh-TW': {
    'step.init': '空的目錄。用按鈕建立檔案與連結；新名稱會自動挑選（a、b、c……）。',
    'step.create': 'create：新檔案 {name}，使用新的 inode #{ino}，連結數為 1。',
    'step.createRevive':
      'create：新檔案 {name}，使用新的 inode #{ino}，連結數為 1。所有（直接或經由其他連結）通往名稱 {name}、原本懸空的符號連結，現在又能用了：符號連結記的是路徑，之後在那個路徑出現的任何檔案，都是它會到達的檔案。',
    'step.ln':
      'ln {src} {name}：新的目錄項目 {name}，指向「同一個」inode #{ino}。連結數現在是 {n}；每個名稱的地位都相同，沒有誰是「原本的」。',
    'step.lnRevive':
      'ln {src} {name}：新的目錄項目 {name}，指向「同一個」inode #{ino}。連結數現在是 {n}；每個名稱的地位都相同，沒有誰是「原本的」。所有（直接或經由其他連結）通往名稱 {name}、原本懸空的符號連結，現在又能用了：符號連結記的是路徑，之後在那個路徑出現的任何檔案，都是它會到達的檔案。',
    'step.lnSym':
      '這個示範只對一般檔案建立硬連結。{src} 是符號連結；ln -s 會建立另一個符號連結。（在 Linux 上，不加 -L 的 ln 會替符號連結本身建立硬連結：是連結的第二個名稱，而不是目標的。）',
    'step.lns':
      'ln -s {src} {name}：{name} 是一個新的小檔案，內容是路徑「{src}」。不會檢查目標是否存在，目標的連結數也不會改變。',
    'step.lnsRevive':
      'ln -s {src} {name}：{name} 是一個新的小檔案，內容是路徑「{src}」。不會檢查目標是否存在，目標的連結數也不會改變。所有（直接或經由其他連結）通往名稱 {name}、原本懸空的符號連結，現在又能用了：符號連結記的是路徑，之後在那個路徑出現的任何檔案，都是它會到達的檔案。',
    'step.cp':
      'cp {src} {name}：新的 inode #{ino}，有自己的一份資料副本。之後對其中一個的寫入不會出現在另一個。',
    'step.cpRevive':
      'cp {src} {name}：新的 inode #{ino}，有自己的一份資料副本。之後對其中一個的寫入不會出現在另一個。所有（直接或經由其他連結）通往名稱 {name}、原本懸空的符號連結，現在又能用了：符號連結記的是路徑，之後在那個路徑出現的任何檔案，都是它會到達的檔案。',
    'step.cpFail': 'cp {src} 失敗：沿著連結走，找不到存在的檔案。',
    'step.write':
      'write {src}：inode #{ino} 的資料變成版本 v{v}。它的 {n} 個硬連結名稱，以及所有指向其中任一名稱的符號連結，都會看到 v{v}。',
    'step.writeCreate':
      // term-ok: fs.protected_symlinks is a sysctl name
      'write {src}：連結懸空，但這次 open() 帶有 O_CREAT，所以核心會沿著連結建立「{missing}」（新的 inode #{ino}，資料 v1），連結又能用了。不帶 O_CREAT（或只是讀取）時 open() 以 ENOENT 失敗；O_NOFOLLOW 不跟隨連結；Linux 開啟 fs.protected_symlinks 時，在 /tmp 這類有 sticky 位元、人人可寫的目錄中，若連結的擁有者不是呼叫者也不是目錄擁有者，就拒絕跟隨。',
    'step.writeLoop':
      'write {src} 以 ELOOP 失敗：符號連結互相指回對方，開啟這個路徑永遠走不到檔案。',
    'step.cpLoop': 'cp {src} 以 ELOOP 失敗：沿著連結走會一直繞圈。',
    'step.cat': 'cat {src}：名稱對應到 inode #{ino}；資料是 v{v}。',
    'step.catSym':
      'cat {src}：{src} 是符號連結；核心把它換成其中存的路徑，再繼續查找，最後到達 inode #{ino}，資料是 v{v}。',
    'step.catDangling':
      'cat {src} 以 ENOENT 失敗：沿著符號連結走到「{missing}」，而它不存在，這就是懸空連結。',
    'step.catLoop': 'cat {src} 以 ELOOP 失敗：符號連結互相指回對方，核心在固定次數之後放棄。',
    'step.mv':
      'mv {src} {name}：只有目錄項目的名稱改變；inode 與它的連結數都不變。原本（直接或經由其他連結）通往名稱 {src} 的 {n} 個符號連結現在懸空；硬連結不受影響。',
    'step.mvRevive':
      'mv {src} {name}：只有目錄項目的名稱改變；inode 與它的連結數都不變。原本（直接或經由其他連結）通往名稱 {src} 的 {n} 個符號連結現在懸空；硬連結不受影響。所有（直接或經由其他連結）通往名稱 {name}、原本懸空的符號連結，現在又能用了：符號連結記的是路徑，之後在那個路徑出現的任何檔案，都是它會到達的檔案。',
    'step.mvStale':
      'mv {src} {name}：只有目錄項目的名稱改變；inode 與它的連結數都不變。存著舊名稱的符號連結原本就到不了任何檔案，沒有變化；硬連結不受影響。',
    'step.mvStaleLoop':
      'mv {src} {name}：只有目錄項目的名稱改變；inode 與它的連結數都不變。存著舊名稱的符號連結原本就到不了任何檔案，沒有變化；硬連結不受影響。但改名後的連結，路徑會繞回自己，所以追蹤時以 ELOOP 失敗。',
    'step.mvLoop':
      'mv {src} {name}：只有目錄項目的名稱改變；inode 與它的連結數都不變，也沒有符號連結指向舊名稱。但改名後的連結，路徑會繞回自己，所以追蹤時以 ELOOP 失敗。',
    'step.mvNoLinks':
      'mv {src} {name}：只有目錄項目的名稱改變；inode 與它的連結數都不變，也沒有符號連結指向舊名稱。',
    'step.mvNoLinksRevive':
      'mv {src} {name}：只有目錄項目的名稱改變；inode 與它的連結數都不變，也沒有符號連結指向舊名稱。所有（直接或經由其他連結）通往名稱 {name}、原本懸空的符號連結，現在又能用了：符號連結記的是路徑，之後在那個路徑出現的任何檔案，都是它會到達的檔案。',
    'step.rmSym': 'rm {src}：刪除的是符號連結本身，它的目標「{target}」不受影響。',
    'step.rmSymDangling':
      'rm {src}：刪除的是符號連結本身。另有 {n} 個符號連結（直接或經由其他連結）通往名稱 {src}，因此懸空。',
    'step.rmKeptDangling':
      'rm {src}：移除一個名稱；inode 的連結數仍是 {links}，所以資料保留。但有 {n} 個符號連結（直接或經由其他連結）通往名稱 {src}，即使檔案還在，仍會懸空。',
    'step.rmKept': 'rm {src}：移除一個名稱；inode 還有 {n} 個連結，所以資料保留。',
    'step.rmFreed':
      'rm {src}：這是 inode #{ino} 的最後一個連結，所以 inode 與它的資料區塊被釋放（假設沒有行程仍開著它）。',
    'step.rmFreedDangling':
      'rm {src}：inode #{ino} 的最後一個連結消失，資料被釋放。現在有 {n} 個符號連結指向找不到東西的名稱而懸空，系統不會自動移除懸空的連結。',
    'step.nosrc': '沒有名為 {src} 的項目。',
    'step.full': '目錄已沒有可用的名稱（a–h）：請先刪除一些東西。',
    'dir.title': '目錄',
    'dir.empty': '空',
    'dir.hard': 'inode #{ino}',
    'dir.sym': '→「{target}」',
    'dir.dangling': '懸空',
    'svg.inode': 'inode #{ino}',
    'svg.inodeInfo': '{links} 個連結 · 版本 {v}',
    'dir.loop': '迴圈（ELOOP）',
    'inode.title': 'Inode',
    'inode.empty': '無',
    'inode.detail': '連結數 {links} · 資料 v{version}',
    'result.title': '最近一次 cat',
    'result.ok': 'inode #{ino}，資料 v{version}',
    'result.dangling': 'ENOENT（懸空）',
    'result.loop': 'ELOOP（符號連結迴圈）',
    'act.src': '項目',
    'act.create': '建立檔案',
    'act.ln': 'ln',
    'act.lns': 'ln -s',
    'act.cp': 'cp',
    'act.write': 'write',
    'act.cat': 'cat',
    'act.mv': 'mv',
    'act.rm': 'rm',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後繼續。',
    'panel.compare': '硬連結與符號連結',
    'cmp.aspect': '項目',
    'cmp.hard': '硬連結',
    'cmp.sym': '符號連結',
    'cmp.is': '是什麼',
    'cmp.is.h': '同一個 inode 的另一個目錄項目',
    'cmp.is.s': '另一個存放路徑的小檔案',
    'cmp.target': '目標被刪除時',
    'cmp.target.h': '沒有影響；資料會存在到最後一個連結消失',
    'cmp.target.s': '連結懸空',
    'cmp.cross': '跨檔案系統',
    'cmp.cross.h': '不可能（inode 編號只在各檔案系統內有意義）',
    'cmp.cross.s': '可以',
    'cmp.dir': '連到目錄',
    'cmp.dir.h': 'Linux 上不允許，root 也不行（避免環）',
    'cmp.dir.s': '允許',
    'cmp.rename': '目標被改名時',
    'cmp.rename.h': '仍然有效',
    'cmp.rename.s': '懸空',
  },
});

export type StringKey = keyof (typeof strings)['en'];
