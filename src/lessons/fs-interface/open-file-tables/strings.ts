import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'Nothing is open yet. Process 100 has only the standard descriptors 0–2 (not shown), the system-wide open-file table is empty, and two files exist on disk.',
    'step.open':
      'Process {pid} calls open("{name}"): the kernel creates system-table entry #{entry} with offset 0 and returns the lowest free descriptor, {fd}.',
    'step.openAgain':
      'Process {pid} opens "{name}" again. It is already open elsewhere, but open() always creates a NEW entry #{entry} with its own offset 0 — two entries, one inode.',
    'step.read':
      'Process {pid} reads {got} bytes from fd {fd}. Entry #{entry} moves its offset {from} → {to}; every descriptor pointing at the entry sees the new offset.',
    'step.eof':
      'Process {pid} reads from fd {fd}, but entry #{entry} is already at the end of the file: read() returns 0 (end of file).',
    'step.dup':
      'Process {pid} calls dup(fd {old}): new descriptor {fd} points at the SAME entry #{entry}, so the two share one offset. The entry’s reference count goes up.',
    'step.fork':
      'Process {parent} forks child {child}. The child gets a copy of the descriptor table (descriptors: {n}); each copy points at the same system-table entry, so parent and child share offsets.',
    'step.forkEmpty':
      'Process {parent} forks child {child}. The parent has no open descriptors, so the child gets an empty descriptor table: a file either process opens later gets its own entry, and no offset is shared.',
    'step.closeShared':
      'Process {pid} closes fd {fd}. Entry #{entry} is still referenced by {n} other descriptors, so it stays; only this table slot is freed.',
    'step.closeShared.one':
      'Process {pid} closes fd {fd}. Entry #{entry} is still referenced by 1 other descriptor, so it stays; only this table slot is freed.',
    'step.closeLast':
      'Process {pid} closes fd {fd}, the last descriptor for entry #{entry}: the entry is removed and the inode’s open count drops.',
    'step.badfd':
      'Process {pid} has no descriptor {fd}: the call fails with EBADF and nothing changes.',
    'step.badproc': 'That process does not exist: nothing happens.',
    'step.emfile':
      'Process {pid} has no free descriptor left (limit reached): open()/dup() fail with EMFILE.',
    'step.maxproc': 'The demo allows at most {n} processes, so fork() is refused here.',
    'svg.entry': 'offset {off} · refs {refs}',
    'svg.inode': 'opened {opens}× · {size} B',
    'col.procs': 'Per-process descriptor tables',
    'col.entries': 'System-wide open-file table',
    'col.inodes': 'Inodes (in memory)',
    'proc.title': 'Process {pid}',
    'proc.empty': 'no open descriptors',
    'fd.label': 'fd {fd} → #{entry}',
    'entry.title': 'Entry #{id}',
    'entry.detail': 'offset {offset} · {n} refs',
    'entry.detail.one': 'offset {offset} · 1 ref',
    'entry.empty': 'no open files',
    'inode.detail': 'size {size} B · {n} open entries',
    'inode.detail.one': 'size {size} B · 1 open entry',
    'act.open': 'open',
    'act.read': 'read 10 B',
    'act.dup': 'dup',
    'act.fork': 'fork',
    'act.close': 'close',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.proc': 'Process',
    'act.fd': 'fd',
    'act.file': 'File',
    'act.syscalls': 'System call',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
    'file.notes': 'notes.txt',
    'file.log': 'log.txt',
    'panel.calls': 'Calls',
  },
  'zh-TW': {
    'step.init':
      '還沒有開啟任何檔案。行程 100 只有標準描述子 0–2（圖中未顯示），系統層的開啟檔案表是空的，磁碟上有兩個檔案。',
    'step.open':
      '行程 {pid} 呼叫 open("{name}")：核心建立系統表項目 #{entry}（位移量 0），並回傳最小的可用描述子 {fd}。',
    'step.openAgain':
      '行程 {pid} 再次開啟 "{name}"。這個檔案已被開啟，但 open() 一律建立「新的」項目 #{entry}，位移量從 0 開始：兩個項目、同一個 inode。',
    'step.read':
      '行程 {pid} 從 fd {fd} 讀取 {got} 位元組。項目 #{entry} 的位移量 {from} → {to}；所有指向該項目的描述子都會看到新的位移量。',
    'step.eof': '行程 {pid} 從 fd {fd} 讀取，但項目 #{entry} 已在檔尾：read() 回傳 0（檔案結尾）。',
    'step.dup':
      '行程 {pid} 呼叫 dup(fd {old})：新描述子 {fd} 指向「同一個」項目 #{entry}，兩者共用一個位移量。項目的參照計數加一。',
    'step.fork':
      '行程 {parent} fork 出子行程 {child}。子行程得到描述子表的副本（{n} 個描述子）；每一份都指向同一個系統表項目，所以父子共用位移量。',
    'step.forkEmpty':
      '行程 {parent} fork 出子行程 {child}。父行程沒有開啟任何描述子，所以子行程得到空的描述子表；之後兩者各自 open 的檔案各有自己的項目，不共用位移量。',
    'step.closeShared':
      '行程 {pid} 關閉 fd {fd}。項目 #{entry} 仍被其他 {n} 個描述子參照，所以保留；只釋放這個表格欄位。',
    'step.closeLast':
      '行程 {pid} 關閉 fd {fd}，這是項目 #{entry} 的最後一個描述子：項目被移除，inode 的開啟計數減少。',
    'step.badfd': '行程 {pid} 沒有描述子 {fd}：呼叫以 EBADF 失敗，狀態不變。',
    'step.badproc': '沒有這個行程：什麼都不會發生。',
    'step.emfile': '行程 {pid} 已沒有可用的描述子（達到上限）：open()／dup() 以 EMFILE 失敗。',
    'step.maxproc': '這個示範最多允許 {n} 個行程，所以這裡拒絕 fork()。',
    'svg.entry': '位移量 {off} · {refs} 個參照',
    'svg.inode': '開啟 {opens} 次 · {size} B',
    'col.procs': '每個行程的描述子表',
    'col.entries': '系統層開啟檔案表',
    'col.inodes': 'Inode（在記憶體中）',
    'proc.title': '行程 {pid}',
    'proc.empty': '沒有開啟的描述子',
    'fd.label': 'fd {fd} → #{entry}',
    'entry.title': '項目 #{id}',
    'entry.detail': '位移量 {offset} · {n} 個參照',
    'entry.empty': '沒有開啟的檔案',
    'inode.detail': '大小 {size} B · {n} 個開啟項目',
    'act.open': 'open',
    'act.read': 'read 10 B',
    'act.dup': 'dup',
    'act.fork': 'fork',
    'act.close': 'close',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.proc': '行程',
    'act.fd': 'fd',
    'act.file': '檔案',
    'act.syscalls': '系統呼叫',
    'act.limit': '已達動作上限（{n}）。請復原或清除後繼續。',
    'file.notes': 'notes.txt',
    'file.log': 'log.txt',
    'panel.calls': '呼叫',
  },
});

export type StringKey = keyof (typeof strings)['en'];
