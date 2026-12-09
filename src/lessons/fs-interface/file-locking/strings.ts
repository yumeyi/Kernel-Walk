import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.initAdv':
      'Advisory locking: the kernel keeps track of locks, but read() and write() never look at them. Only programs that call flock() themselves cooperate.',
    'step.initMand':
      'Mandatory locking (as an idea): the kernel checks locks on every read() and write(); a conflicting call blocks (or fails with EAGAIN under O_NONBLOCK), even in programs that never asked for a lock. This demo simply refuses it, and converts locks as flock() does: the old lock is dropped first (a real fcntl() conversion is atomic). Linux removed this feature in 5.15.',
    'step.grantS':
      'Process {p} takes a shared (read) lock. Any number of shared locks can coexist.',
    'step.grantX': 'Process {p} takes the exclusive (write) lock. Nobody else holds a lock now.',
    'step.convertS':
      'Process {p} converts its lock to shared. Like flock(), the demo drops the old lock first, then acquires the new one — the conversion is not atomic.',
    'step.convertX':
      'Process {p} converts its lock to exclusive. Like flock(), the demo drops the old lock first, then acquires the new one — the conversion is not atomic.',
    'step.waitS':
      'Process {p} asks for a shared lock but it conflicts with the current exclusive holder, so the lock call blocks: {p} joins the wait queue.',
    'step.waitX':
      'Process {p} asks for an exclusive lock but it conflicts with a current holder, so the lock call blocks: {p} joins the wait queue.',
    'step.convertSGrant':
      'Process {p} converts its exclusive lock to shared. That releases the exclusive hold, so the shared lock is granted to {who} as well, from the queue.',
    'step.convertWaitX':
      'Process {p} wants to convert to exclusive, but another holder conflicts. Its old lock is already gone and it now waits in the queue.',
    'step.alreadyS': 'Process {p} already holds a shared lock: nothing changes.',
    'step.alreadyX': 'Process {p} already holds an exclusive lock: nothing changes.',
    'step.unlock': 'Process {p} releases its lock.',
    'step.unlockGrant':
      'Process {p} releases its lock; the lock now goes to the queue, in arrival order: {who}.',
    'step.notHeld': 'Process {p} holds no lock, so unlocking does nothing.',
    'step.blocked':
      'Process {p} is blocked inside its lock call and cannot do anything until the lock is granted.',
    'step.badproc': 'That process does not exist.',
    'step.read':
      'Process {p} reads the file. No exclusive lock held by anyone else, so the data is consistent.',
    'step.readTorn':
      'Process {p} reads the file. No one else holds an exclusive lock, so the read is not held up; but an earlier unprotected write already tore the file, so the data it reads is inconsistent.',
    'step.write': 'Process {p} writes the file. No conflicting lock held by anyone else.',
    'step.readIgnored':
      'Process {p} reads while {who} holds an exclusive lock. The kernel does not check advisory locks, so the read succeeds — and may see half-written data.',
    'step.writeIgnored':
      'Process {p} writes while a lock is held by {who}. Advisory locking does not stop it: the file can now be torn (inconsistent). Only a process that asked for the lock would have waited.',
    'step.readDenied':
      'Process {p} tries to read while {who} holds an exclusive lock. Mandatory locking: the kernel refuses the read.',
    'step.writeDenied':
      'Process {p} tries to write while a lock is held by {who}. Mandatory locking: the kernel refuses the write.',
    'mode.label': 'Locking mode',
    'mode.advisory': 'Advisory (flock / fcntl)',
    'mode.mandatory': 'Mandatory (kernel-enforced)',
    'proc.title': 'Process {p}',
    'status.idle': 'no lock',
    'status.shared': 'shared lock',
    'status.exclusive': 'exclusive lock',
    'status.waiting': 'waiting for lock',
    'file.title': 'data.db',
    'file.ok': 'consistent',
    'file.torn': 'torn — a write overlapped another lock',
    'queue.title': 'Wait queue',
    'queue.empty': 'empty',
    'act.proc': 'Process',
    'act.shared': 'lock shared',
    'act.exclusive': 'lock exclusive',
    'act.unlock': 'unlock',
    'act.read': 'read',
    'act.write': 'write',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
    'panel.compare': 'Shared vs exclusive',
    'cmp.head': 'Holder \\ Request',
    'cmp.none': 'nobody',
    'cmp.s': 'shared',
    'cmp.x': 'exclusive',
    'cmp.grant': 'granted',
    'cmp.wait': 'waits',
  },
  'zh-TW': {
    'step.initAdv':
      '建議式鎖定：核心會記錄鎖，但 read() 與 write() 從不檢查它們。只有自己呼叫 flock() 的程式才會互相配合。',
    'step.initMand':
      '強制式鎖定（概念）：核心在每次 read() 與 write() 都檢查鎖；衝突的呼叫會被阻擋（設了 O_NONBLOCK 時以 EAGAIN 失敗），即使對方的程式從未要求鎖。這個示範直接拒絕；鎖的轉換也照 flock() 先放掉舊鎖（真實的 fcntl() 轉換是不可分割的）。Linux 已在 5.15 移除這項功能。',
    'step.grantS': '行程 {p} 取得共享（讀）鎖。共享鎖可以同時存在任意多個。',
    'step.grantX': '行程 {p} 取得獨占（寫）鎖。現在沒有其他人持有鎖。',
    'step.convertS':
      '行程 {p} 把鎖轉換成共享鎖。和 flock() 一樣，示範先放掉舊鎖，再取得新鎖，轉換不是不可分割的。',
    'step.convertX':
      '行程 {p} 把鎖轉換成獨占鎖。和 flock() 一樣，示範先放掉舊鎖，再取得新鎖，轉換不是不可分割的。',
    'step.waitS':
      '行程 {p} 要求共享鎖，但與目前的獨占持有者衝突，所以鎖定呼叫阻塞：{p} 進入等待佇列。',
    'step.waitX': '行程 {p} 要求獨占鎖，但與目前的持有者衝突，所以鎖定呼叫阻塞：{p} 進入等待佇列。',
    'step.convertSGrant':
      '行程 {p} 把獨占鎖轉換成共享鎖。獨占的持有因此解除，佇列中 {who} 的共享鎖要求也一併獲准。',
    'step.convertWaitX':
      '行程 {p} 想轉換成獨占鎖，但與其他持有者衝突。它的舊鎖已經釋放，現在在佇列中等待。',
    'step.alreadyS': '行程 {p} 已經持有共享鎖：沒有任何變化。',
    'step.alreadyX': '行程 {p} 已經持有獨占鎖：沒有任何變化。',
    'step.unlock': '行程 {p} 釋放它的鎖。',
    'step.unlockGrant': '行程 {p} 釋放鎖；{who} 排隊中的要求現在可以依到達順序被授予。',
    'step.notHeld': '行程 {p} 沒有持有鎖，所以解鎖不會有任何效果。',
    'step.blocked': '行程 {p} 阻塞在鎖定呼叫中，在鎖被授予之前什麼都不能做。',
    'step.badproc': '沒有這個行程。',
    'step.read': '行程 {p} 讀取檔案。沒有其他人持有獨占鎖，所以資料是一致的。',
    'step.readTorn':
      '行程 {p} 讀取檔案。沒有其他人持有獨占鎖，所以讀取不會被擋；但先前不受保護的寫入已經讓檔案不一致，讀到的資料並不一致。',
    'step.write': '行程 {p} 寫入檔案。沒有其他人持有衝突的鎖。',
    'step.readIgnored':
      '行程 {p} 在 {who} 持有獨占鎖時讀取。核心不檢查建議式鎖，所以讀取成功，卻可能看到寫到一半的資料。',
    'step.writeIgnored':
      '行程 {p} 在 {who} 持有鎖時寫入。建議式鎖擋不住它：檔案現在可能「被撕裂」（內容不一致）。只有主動要求鎖的行程才會等待。',
    'step.readDenied': '行程 {p} 在 {who} 持有獨占鎖時嘗試讀取。強制式鎖定：核心拒絕這次讀取。',
    'step.writeDenied': '行程 {p} 在 {who} 持有鎖時嘗試寫入。強制式鎖定：核心拒絕這次寫入。',
    'mode.label': '鎖定模式',
    'mode.advisory': '建議式（flock／fcntl）',
    'mode.mandatory': '強制式（由核心強制）',
    'proc.title': '行程 {p}',
    'status.idle': '沒有鎖',
    'status.shared': '共享鎖',
    'status.exclusive': '獨占鎖',
    'status.waiting': '等待鎖中',
    'file.title': 'data.db',
    'file.ok': '一致',
    'file.torn': '已被撕裂：有寫入與他人的鎖重疊',
    'queue.title': '等待佇列',
    'queue.empty': '空',
    'act.proc': '行程',
    'act.shared': '要求共享鎖',
    'act.exclusive': '要求獨占鎖',
    'act.unlock': '解鎖',
    'act.read': '讀',
    'act.write': '寫',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後繼續。',
    'panel.compare': '共享與獨占',
    'cmp.head': '持有者 \\ 要求',
    'cmp.none': '無人',
    'cmp.s': '共享',
    'cmp.x': '獨占',
    'cmp.grant': '可授予',
    'cmp.wait': '需等待',
  },
});

export type StringKey = keyof (typeof strings)['en'];
