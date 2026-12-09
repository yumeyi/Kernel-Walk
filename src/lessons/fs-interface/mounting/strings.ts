import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'Only the root file system is mounted. /mnt, /data and /home are ordinary directories; /mnt and /home contain a file each.',
    'step.mount':
      'mount {dev} on {at}: the directory {at} now stands for the root of the {dev} file system. The mount table gains an entry.',
    'step.mountHide':
      'mount {dev} on {at}: whatever {at} contained is hidden while the mount lasts ({n} files can no longer be reached through {at} — but they are not deleted).',
    'step.mountHide.one':
      'mount {dev} on {at}: whatever {at} contained is hidden while the mount lasts (1 file can no longer be reached through {at} — but it is not deleted).',
    'step.umount':
      'umount {dev}: the entry leaves the mount table and {at} is an ordinary directory again.',
    'step.umountShow':
      'umount {dev}: {at} is an ordinary directory again, and its original {n} files reappear unchanged.',
    'step.umountShow.one':
      'umount {dev}: {at} is an ordinary directory again, and its original file reappears unchanged.',
    'step.busy':
      'umount {dev} fails with EBUSY: the current directory is inside it, so the file system is in use. Leave it (cd /) and try again.',
    'step.notMounted': '{dev} is not mounted.',
    'step.alreadyMounted':
      '{dev} is already mounted; in this demo each device is mounted only once.',
    'step.pointTaken':
      '{at} already has a file system mounted on it. (Linux would stack the new mount on top; this demo refuses.)',
    'step.cd': 'cd {path}: the current directory is now inside the {fs} file system.',
    'step.cdRoot': 'cd {path}: the current directory is now inside the root file system.',
    'step.cdFail': 'cd {path} fails: no such directory in the visible namespace.',
    'step.lookupRoot':
      'Resolve {path}: no mount point on the way, so the lookup stays in the root file system.',
    'step.lookupCross':
      'Resolve {path}: the walk reaches the mount point {at}, switches to the {fs} file system and continues there with {rel}.',
    'step.lookupMasked':
      '{path} exists in the root file system, but a mounted file system covers {at}, so the lookup goes into that one instead — and finds nothing.',
    'step.lookupMissing': '{path} does not exist in the file system that covers it.',
    'ctl.dev': 'Device',
    'ctl.at': 'Mount point',
    'ctl.mount': 'mount',
    'ctl.umount': 'umount',
    'ctl.statPath': 'Path for stat',
    'ctl.cdPath': 'Path for cd',
    'ctl.lookup': 'stat',
    'ctl.cd': 'cd',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
    'tab.table': 'Mount table',
    'table.empty': 'No file systems mounted besides /',
    'table.root': 'rootfs on /',
    'table.row': '{dev} on {at}',
    'tree.title': 'Visible namespace',
    'tree.hidden': 'hidden by a mount',
    'tree.cwd': 'Current directory: {dir} on {fs}',
    'last.title': 'Last lookup',
    'last.ok': '{path} → {fs}',
    'last.fail': '{path} → not found',
    'fs.root': 'root',
    'fs.usb': 'usb',
    'fs.cd': 'cd',
  },
  'zh-TW': {
    'step.init':
      '只有根檔案系統被掛載。/mnt、/data 與 /home 都是一般目錄；/mnt 與 /home 各有一個檔案。',
    'step.mount':
      'mount {dev} 到 {at}：目錄 {at} 現在代表 {dev} 檔案系統的根。掛載表多了一筆項目。',
    'step.mountHide':
      'mount {dev} 到 {at}：掛載期間，{at} 原本的內容被遮蔽（經由 {at} 再也到不了原本的 {n} 個檔案，但檔案並沒有被刪除）。',
    'step.umount': 'umount {dev}：項目從掛載表移除，{at} 又變回一般目錄。',
    'step.umountShow': 'umount {dev}：{at} 又變回一般目錄，原本的 {n} 個檔案原封不動地重新出現。',
    'step.busy':
      'umount {dev} 以 EBUSY 失敗：目前目錄在它裡面，所以這個檔案系統正在使用中。請先離開（cd /）再試。',
    'step.notMounted': '{dev} 並未掛載。',
    'step.alreadyMounted': '{dev} 已經掛載；這個示範中每個裝置只掛載一次。',
    'step.pointTaken':
      '{at} 上已經掛了一個檔案系統。（Linux 允許把新的掛載疊上去；這個示範則拒絕。）',
    'step.cd': 'cd {path}：目前目錄現在位於 {fs} 檔案系統內。',
    'step.cdRoot': 'cd {path}：目前目錄現在位於根檔案系統內。',
    'step.cdFail': 'cd {path} 失敗：可見的 namespace 中沒有這個目錄。',
    'step.lookupRoot': '解析 {path}：路上沒有掛載點，所以查找停留在根檔案系統。',
    'step.lookupCross':
      '解析 {path}：走到掛載點 {at}，切換到 {fs} 檔案系統，並在其中繼續查找 {rel}。',
    'step.lookupMasked':
      '{path} 在根檔案系統中存在，但已有檔案系統掛載在 {at}，所以查找改進入那個檔案系統，而且什麼也找不到。',
    'step.lookupMissing': '涵蓋這個路徑的檔案系統中沒有 {path}。',
    'ctl.dev': '裝置',
    'ctl.at': '掛載點',
    'ctl.mount': 'mount',
    'ctl.umount': 'umount',
    'ctl.statPath': 'stat 的路徑',
    'ctl.cdPath': 'cd 的路徑',
    'ctl.lookup': 'stat',
    'ctl.cd': 'cd',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後繼續。',
    'tab.table': '掛載表',
    'table.empty': '除了 / 之外沒有掛載其他檔案系統',
    'table.root': 'rootfs 掛在 /',
    'table.row': '{dev} 掛在 {at}',
    'tree.title': '可見的 namespace',
    'tree.hidden': '被掛載遮蔽',
    'tree.cwd': '目前目錄：{fs} 上的 {dir}',
    'last.title': '最近一次查找',
    'last.ok': '{path} → {fs}',
    'last.fail': '{path} → 找不到',
    'fs.root': 'root',
    'fs.usb': 'usb',
    'fs.cd': 'cd',
  },
});

export type StringKey = keyof (typeof strings)['en'];
