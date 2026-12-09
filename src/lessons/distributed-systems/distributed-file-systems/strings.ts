import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init.nfs':
      'NFS style. The server stores the file (version 1) and remembers nothing about its clients: every request carries all the information needed, so the server can crash and restart without clients noticing anything but a delay.',
    'step.init.afs':
      'AFS style. The server stores the file (version 1) and keeps a record of which clients have a cached copy — a callback promise to tell them when the file changes.',
    'step.nfsOpenFetch':
      'Client {c} opens the file. NFS clients check with the server on open (close-to-open consistency): the cached copy is missing or outdated, so the client fetches version {v} (2 messages) and trusts it for {t} time units.',
    'step.nfsOpenSame':
      'Client {c} opens the file and asks the server (1 message): its cached version {v} is still current, nothing to fetch. It is trusted for {t} more time units.',
    'step.nfsReadCached':
      'Client {c} reads version {v} from its cache. The trust period has not expired, so no message is sent — fast.',
    'step.nfsReadStale':
      'Client {c} reads version {v} from its cache without asking the server — but the server already has version {server}. The cache is trusted for {t} time units, so a read can be stale during that time.',
    'step.nfsReadCheck':
      'Client {c}’s trust period has expired, so it asks the server first (1 message): its cached version {v} is still current. Checking costs a message, but bounds the staleness.',
    'step.nfsReadFetch':
      'Client {c}’s trust period has expired, so it asks the server first. Its copy is outdated, so it fetches and caches version {v} (2 messages). Checking costs messages, but bounds the staleness.',
    'step.afsOpenLocal':
      'Client {c} opens the file. It has version {v} cached and the server has not broken its callback, so the copy is valid: no message at all.',
    'step.afsOpenFetch':
      'Client {c} has no valid cached copy, so it fetches the whole file (version {v}, 1 message). The server records a callback promise for {c}.',
    'step.afsRead':
      'Client {c} reads its local copy, version {v}. In AFS the file is cached whole and reads never go to the server while it is open.',
    'step.afsReadStale':
      'Client {c} reads its local copy, version {v}, although the server has version {server}. Session semantics: a file that is open keeps the version it was opened with; the new version appears at the next open.',
    'step.readOwn':
      'Client {c} reads its own unsent write, version {v}, from its local copy. Reading your own changes is always consistent; it is not a stale read.',
    'step.readOwnCheck':
      'Client {c}’s trust period has expired, so it checks the file’s attributes with the server (1 message), then reads its own unsent write, version {v}, from its local copy. Reading your own changes is always consistent; it is not a stale read.',
    'list.sep': ', ',
    'step.write':
      'Client {c} writes to its local copy, creating version {v}. Nothing is sent to the server yet; other clients cannot see it.',
    'step.nfsClose':
      'Client {c} closes the modified file: it writes version {v} to the server (1 message). The last client to close wins.',
    'step.afsClose':
      'Client {c} closes the modified file: the whole file (version {v}) is stored on the server (1 message).',
    'step.afsCloseBreak':
      'Client {c} closes the modified file and stores version {v} (1 message). The server then breaks the callbacks of {who} ({n} messages): their cached copies are marked invalid, so their next open will fetch the new version.',
    'step.afsCloseBreak.one':
      'Client {c} closes the modified file and stores version {v} (1 message). The server then breaks the callback of {who} (1 message): its cached copy is marked invalid, so its next open will fetch the new version.',
    'step.closeClean': 'Client {c} closes the file; it was not modified, so nothing is sent.',
    'step.tick': 'One time unit passes (now {now}).',
    'step.alreadyOpen': 'Client {c} already has the file open: ignored.',
    'step.notOpen': 'Client {c} does not have the file open: ignored.',
    'step.badclient': 'Unknown client: ignored.',
    'mode.label': 'Protocol',
    'mode.nfs': 'NFS-style (stateless, timed cache)',
    'mode.afs': 'AFS-style (callbacks, whole file)',
    'col.server': 'Server',
    'col.clients': 'Clients',
    'server.file': 'file: version {v}',
    'server.state.nfs': 'remembers no client state (stateless)',
    'server.state.afs': 'callback promises: {list}',
    'server.none': 'none',
    'client.title': 'Client {c}',
    'client.closed': 'file closed',
    'client.open': 'file open',
    'client.cache': 'cached version: {v}',
    'client.nocache': 'nothing cached',
    'client.trust': 'cache trusted until time {t}',
    'client.callback': 'callback: {state}',
    'client.cb.ok': 'valid',
    'client.cb.broken': 'broken / none',
    'client.dirty': 'modified locally, not yet sent',
    'metric.time': 'Time',
    'metric.msgs': 'Messages (to and from the server)',
    'metric.stale': 'Stale reads',
    'read.last': 'Last read by {c}: version {v}',
    'read.stale': 'stale',
    'read.fresh': 'current',
    'act.client': 'Client',
    'act.open': 'open',
    'act.read': 'read',
    'act.write': 'write',
    'act.close': 'close',
    'act.tick': 'Time passes',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
  },
  'zh-TW': {
    'step.init.nfs':
      'NFS 風格。伺服器存放檔案（版本 1），完全不記得它的用戶端：每個要求都帶著所需的全部資訊，所以伺服器當機重啟時，用戶端除了延遲之外什麼也不會察覺。',
    'step.init.afs':
      'AFS 風格。伺服器存放檔案（版本 1），並記錄哪些用戶端有快取的副本——這是一種 callback（回呼）承諾，檔案改變時會通知它們。',
    'step.nfsOpenFetch':
      '用戶端 {c} 開啟檔案。NFS 用戶端在開啟時會向伺服器確認（close-to-open 一致性）：快取的副本不存在或已過時，所以用戶端取得版本 {v}（2 個訊息），並信任它 {t} 個時間單位。',
    'step.nfsOpenSame':
      '用戶端 {c} 開啟檔案並詢問伺服器（1 個訊息）：它快取的版本 {v} 仍是最新的，不必再取。它再被信任 {t} 個時間單位。',
    'step.nfsReadCached':
      '用戶端 {c} 從快取讀到版本 {v}。信任期間還沒結束，所以不送任何訊息——很快。',
    'step.nfsReadStale':
      '用戶端 {c} 從快取讀到版本 {v}，沒有詢問伺服器——但伺服器已經是版本 {server}。快取被信任 {t} 個時間單位，所以這段期間內讀到的可能是過時的。',
    'step.nfsReadCheck':
      '用戶端 {c} 的信任期間已過，所以它先詢問伺服器（1 個訊息）：快取的版本 {v} 仍是最新的。確認要花訊息，但限制了過時的程度。',
    'step.nfsReadFetch':
      '用戶端 {c} 的信任期間已過，所以它先詢問伺服器。它的副本已過時，於是取得並快取版本 {v}（2 個訊息）。確認要花訊息，但限制了過時的程度。',
    'step.afsOpenLocal':
      '用戶端 {c} 開啟檔案。它快取了版本 {v}，而伺服器沒有撤銷它的 callback，所以副本有效：完全不送訊息。',
    'step.afsOpenFetch':
      '用戶端 {c} 沒有有效的快取副本，所以取得整個檔案（版本 {v}，1 個訊息）。伺服器為 {c} 記錄一個 callback promise。',
    'step.afsRead':
      '用戶端 {c} 讀取本機副本，版本 {v}。在 AFS 中檔案是整個快取下來的，開啟期間讀取永遠不會去找伺服器。',
    'step.afsReadStale':
      '用戶端 {c} 讀取本機副本，版本 {v}，儘管伺服器已經是版本 {server}。session semantics：開啟中的檔案維持它開啟時的版本；新版本要到下次開啟才會出現。',
    'step.readOwn':
      '用戶端 {c} 從本機副本讀到自己尚未送出的寫入（版本 {v}）。讀自己的修改一定一致，不算過時讀取。',
    'step.readOwnCheck':
      '用戶端 {c} 的信任期間已過，所以先向伺服器確認檔案屬性（1 個訊息），再從本機副本讀到自己尚未送出的寫入（版本 {v}）。讀自己的修改一定一致，不算過時讀取。',
    'list.sep': '、',
    'step.write': '用戶端 {c} 寫入本機副本，產生版本 {v}。目前還沒送到伺服器；其他用戶端看不到。',
    'step.nfsClose':
      '用戶端 {c} 關閉被修改過的檔案：把版本 {v} 寫到伺服器（1 個訊息）。最後關閉的用戶端獲勝。',
    'step.afsClose':
      '用戶端 {c} 關閉被修改過的檔案：整個檔案（版本 {v}）被存到伺服器（1 個訊息）。',
    'step.afsCloseBreak':
      '用戶端 {c} 關閉被修改過的檔案並存入版本 {v}（1 個訊息）。伺服器接著撤銷 {who} 的 callback（{n} 個訊息）：{who} 快取的副本被標為無效，所以下次開啟時會取得新版本。',
    'step.closeClean': '用戶端 {c} 關閉檔案；它沒有被修改，所以不送任何東西。',
    'step.tick': '過了一個時間單位（現在是 {now}）。',
    'step.alreadyOpen': '用戶端 {c} 已經開啟了檔案：忽略。',
    'step.notOpen': '用戶端 {c} 沒有開啟檔案：忽略。',
    'step.badclient': '不明的用戶端：忽略。',
    'mode.label': '協定',
    'mode.nfs': 'NFS 風格（無狀態、有時效的快取）',
    'mode.afs': 'AFS 風格（callback、整檔）',
    'col.server': '伺服器',
    'col.clients': '用戶端',
    'server.file': '檔案：版本 {v}',
    'server.state.nfs': '不記得任何用戶端的狀態（無狀態）',
    'server.state.afs': 'Callback promise：{list}',
    'server.none': '無',
    'client.title': '用戶端 {c}',
    'client.closed': '檔案已關閉',
    'client.open': '檔案已開啟',
    'client.cache': '快取的版本：{v}',
    'client.nocache': '沒有快取',
    'client.trust': '快取被信任到時間 {t}',
    'client.callback': 'Callback：{state}',
    'client.cb.ok': '有效',
    'client.cb.broken': '已撤銷／沒有',
    'client.dirty': '本機已修改，尚未送出',
    'metric.time': '時間',
    'metric.msgs': '與伺服器之間的訊息',
    'metric.stale': '讀到過時資料',
    'read.last': '{c} 最近一次讀取：版本 {v}',
    'read.stale': '過時',
    'read.fresh': '最新',
    'act.client': '用戶端',
    'act.open': '開啟',
    'act.read': '讀取',
    'act.write': '寫入',
    'act.close': '關閉',
    'act.tick': '時間經過',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後再繼續。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
