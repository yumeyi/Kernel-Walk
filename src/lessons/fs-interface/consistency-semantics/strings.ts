import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.unix':
      'UNIX semantics: there is one copy of the file. A write is visible to every process that has the file open the moment it completes, and all handles share the data.',
    'init.session':
      'Session semantics (AFS): opening takes a private copy; writes change only that copy; closing sends it back. Others see your changes only if they open after you close.',
    'init.immutable':
      'Immutable shared files: a published version never changes. A “write” publishes a new version and makes the name refer to it; readers of the old version keep a stable snapshot.',
    'open.unix': 'User {u} opens the file. The content is "{content}".',
    'open.session': 'User {u} opens the file and receives a private copy: "{content}".',
    'open.immutable':
      'User {u} opens the file: the name currently refers to version {ver}, "{content}". This handle stays bound to version {ver}.',
    'step.alreadyOpen': 'User {u} already has the file open.',
    'step.notOpen': 'User {u} does not have the file open.',
    'step.read': 'User {u} reads "{content}" — up to date.',
    'step.readOwn':
      'User {u} reads "{content}": its own changes, kept in its private copy. Nobody else sees them until {u} closes the file.',
    'step.readStale':
      'User {u} reads "{content}", but the shared file now holds "{latest}". Under these semantics the handle is not updated until it is reopened.',
    'write.unix':
      'User {u} appends {tok}. The one shared copy changes immediately, so every open handle sees it.',
    'write.session': 'User {u} appends {tok} to the private copy only. Nobody else can see it yet.',
    'write.immutable':
      'User {u} publishes version {ver} containing {tok}. Version {ver} is a new file; the old versions are untouched and the name now points at version {ver}.',
    'write.immutableLost':
      'User {u} publishes version {ver} containing {tok}, built from an older version. The name now points at it, and what was written there — "{lost}" — is no longer reachable through the name (the old version still exists, but new opens will not see it): a lost update.',
    'close.unix':
      'User {u} closes the file. Nothing needs to be sent: the data was already shared.',
    'close.sessionClean':
      'User {u} closes without having changed the copy, so nothing is sent back.',
    'close.sessionWrite':
      'User {u} closes: the private copy "{content}" replaces the shared file. From now on, new opens see it.',
    'close.sessionLost':
      'User {u} closes: the private copy "{content}" replaces the shared file — including everything the other user wrote in the meantime ("{lost}" is lost). Last close wins.',
    'close.immutable':
      'User {u} closes the file. Nothing to flush: published versions are already final.',
    'mode.label': 'Semantics',
    'mode.unix': 'UNIX',
    'mode.session': 'Session (AFS)',
    'mode.immutable': 'Immutable shared files',
    'user.title': 'User {u}',
    'user.group': 'User',
    'user.closed': 'file closed',
    'user.open': 'opened: sees',
    'user.ahead': 'unsaved changes (private copy)',
    'shared.title': 'Shared file on the server',
    'shared.version': 'version {n}',
    'lost.title': 'Lost updates',
    'lost.none': 'none',
    'seen.title': 'Last read',
    'act.open': 'open',
    'act.read': 'read',
    'act.write': 'write',
    'act.close': 'close',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
    'panel.compare': 'Comparison',
    'cmp.aspect': 'Aspect',
    'cmp.visible': 'A’s write becomes visible to B…',
    'cmp.conflict': 'Concurrent writers',
    'cmp.cost': 'Typical cost',
    'cmp.unix': 'UNIX',
    'cmp.session': 'Session',
    'cmp.immutable': 'Immutable',
    'cmp.visible.unix': 'immediately',
    'cmp.visible.session': 'after A closes and B (re)opens',
    'cmp.visible.immutable': 'after the new version is published and B opens the name again',
    'cmp.conflict.unix': 'interleave on the one copy; needs locks',
    'cmp.conflict.session': 'last close wins',
    'cmp.conflict.immutable': 'last publish wins; no torn data',
    'cmp.cost.unix': 'every write must reach the shared copy (hard to cache on clients)',
    'cmp.cost.session': 'cheap: local work, one write-back per session',
    'cmp.cost.immutable': 'new copy per update; easy to cache and replicate',
  },
  'zh-TW': {
    'init.unix':
      'UNIX 語意：檔案只有一份。寫入完成的當下，每個開著這個檔案的行程都看得到，而且所有 handle 共用同一份資料。',
    'init.session':
      'session semantics（AFS）：開啟時取得私有副本；寫入只改變那份副本；關閉時再送回去。別人只有在你關閉「之後」才開啟，才看得到你的修改。',
    'init.immutable':
      '不可變的共享檔案：已發布的版本永遠不會改變。「寫入」會發布一個新版本並讓名稱指向它；舊版本的讀者看到的是穩定的快照。',
    'open.unix': '使用者 {u} 開啟檔案。內容是「{content}」。',
    'open.session': '使用者 {u} 開啟檔案，取得私有副本：「{content}」。',
    'open.immutable':
      '使用者 {u} 開啟檔案：名稱目前指向版本 {ver}，內容「{content}」。這個 handle 會固定綁在版本 {ver}。',
    'step.alreadyOpen': '使用者 {u} 已經開著這個檔案。',
    'step.notOpen': '使用者 {u} 沒有開啟這個檔案。',
    'step.read': '使用者 {u} 讀到「{content}」，是最新的。',
    'step.readOwn':
      '使用者 {u} 讀到「{content}」：這是它自己的修改，存在私有副本中；在 {u} 關閉檔案之前，其他人都看不到。',
    'step.readStale':
      '使用者 {u} 讀到「{content}」，但共享檔案現在是「{latest}」。在這種語意下，handle 要重新開啟才會更新。',
    'write.unix': '使用者 {u} 附加 {tok}。唯一的共享副本立刻改變，所以每個開啟的 handle 都看得到。',
    'write.session': '使用者 {u} 只把 {tok} 附加到私有副本。其他人目前還看不到。',
    'write.immutable':
      '使用者 {u} 發布版本 {ver}，內容包含 {tok}。版本 {ver} 是新檔案；舊版本不動，名稱現在指向版本 {ver}。',
    'write.immutableLost':
      '使用者 {u} 以較舊的版本為基礎發布版本 {ver}（內容包含 {tok}）。名稱現在指向它，更新「{lost}」再也無法經由這個名稱到達（舊版本仍在，但之後的開啟看不到它）：發生了更新遺失。',
    'close.unix': '使用者 {u} 關閉檔案。不需要送出任何東西：資料早就共享了。',
    'close.sessionClean': '使用者 {u} 關閉檔案，而且沒有修改過副本，所以不會送回任何東西。',
    'close.sessionWrite':
      '使用者 {u} 關閉：私有副本「{content}」取代共享檔案。從現在起，新開啟的人會看到它。',
    'close.sessionLost':
      '使用者 {u} 關閉：私有副本「{content}」取代共享檔案，連同另一位使用者這段期間寫的內容一起蓋掉（「{lost}」遺失）。最後關閉者獲勝。',
    'close.immutable': '使用者 {u} 關閉檔案。沒有東西要寫回：已發布的版本本來就是定案的。',
    'mode.label': '語意',
    'mode.unix': 'UNIX',
    'mode.session': 'Session（AFS）',
    'mode.immutable': '不可變的共享檔案',
    'user.title': '使用者 {u}',
    'user.group': '使用者',
    'user.closed': '檔案已關閉',
    'user.open': '已開啟，看到：',
    'user.ahead': '尚未寫回的修改（私有副本）',
    'shared.title': '伺服器上的共享檔案',
    'shared.version': '版本 {n}',
    'lost.title': '遺失的更新',
    'lost.none': '無',
    'seen.title': '最近一次讀取',
    'act.open': 'open',
    'act.read': 'read',
    'act.write': 'write',
    'act.close': 'close',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後繼續。',
    'panel.compare': '比較',
    'cmp.aspect': '項目',
    'cmp.visible': 'A 的寫入何時對 B 可見……',
    'cmp.conflict': '同時寫入的人',
    'cmp.cost': '典型成本',
    'cmp.unix': 'UNIX',
    'cmp.session': 'Session',
    'cmp.immutable': '不可變',
    'cmp.visible.unix': '立刻',
    'cmp.visible.session': 'A 關閉、B（重新）開啟之後',
    'cmp.visible.immutable': '新版本發布、B 再次開啟該名稱之後',
    'cmp.conflict.unix': '在唯一的副本上交錯；需要鎖',
    'cmp.conflict.session': '最後關閉者獲勝',
    'cmp.conflict.immutable': '最後發布者獲勝；不會有寫到一半的資料',
    'cmp.cost.unix': '每次寫入都要到達共享副本（用戶端很難快取）',
    'cmp.cost.session': '便宜：在本機工作，每個 session 只寫回一次',
    'cmp.cost.immutable': '每次更新產生新副本；容易快取與複製',
  },
});

export type StringKey = keyof (typeof strings)['en'];
