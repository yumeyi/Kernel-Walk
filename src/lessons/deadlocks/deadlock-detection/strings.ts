import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    start:
      'Detection looks at who holds what (Allocation) and who is waiting for what right now (Request). Available is ({avail}).',
    initNone:
      'Work = Available = ({work}). Every process holds something, so none is marked finished yet.',
    init: 'Work = Available = ({work}). {free} processes hold nothing, so they are marked finished at once: they cannot be part of a cycle.',
    initOne:
      'Work = Available = ({work}). {free} process holds nothing, so it is marked finished at once: it cannot be part of a cycle.',
    'init.again':
      'Run detection again on the reduced system. Work = ({work}); {free} processes already count as finished.',
    'init.againOne':
      'Run detection again on the reduced system. Work = ({work}); {free} process already counts as finished.',
    'scan.ok':
      'P{n}: Request ({req}) ≤ Work ({work}). Assume it gets what it wants and finishes: release ({release}), Work becomes ({newWork}).',
    'scan.fail': 'P{n}: Request ({req}) is not ≤ Work ({work}). Skip it for now.',
    'end.free': 'Every process can finish (order {seq}). No deadlock exists in this state.',
    'end.freeNone':
      'No process holds anything, so every one was marked finished at once. No deadlock exists in this state.',
    'marker.victim': 'Abort P{n}',
    'end.deadlock':
      'No unfinished process can proceed. Deadlocked: {set}. Each of them waits for resources held by processes in the same set.',
    'rec.abortAll':
      'Recovery: abort every deadlocked process ({set}). They release ({release}), so Available becomes ({avail}). Simple but throws away all their work.',
    'rec.victim':
      'Recovery: abort the victim P{n}, which holds the most resource units ({held}). It releases ({release}); Available becomes ({avail}).',
    'rec.victimTie':
      'Recovery: abort the victim P{n}, which holds the most resource units ({held}, tied with {tied}; the lowest number is chosen). It releases ({release}); Available becomes ({avail}).',
    'rec.done':
      'Detection finds no deadlock any more. Recovered after aborting {count} processes: {set}.',
    'rec.doneOne':
      'Detection finds no deadlock any more. Recovered after aborting {count} process: {set}.',
    'rec.still': 'Still deadlocked: {set}. Pick the next victim.',
    'verdict.free': 'No deadlock',
    'verdict.deadlock': 'Deadlock',
    'verdict.recovered': 'Deadlock recovered',
    'mx.alloc': 'Allocation',
    'mx.request': 'Request',
    'mx.avail': 'Available',
    'mx.work': 'Work',
    'mx.proc': 'Process',
    'order.title': 'Finish order found',
    'order.none': 'none yet',
    'order.noneFinal': 'nobody',
    'dead.title': 'Deadlocked set',
    'aborted.title': 'Aborted',
    'rec.label': 'Recovery',
    'mode.none': 'Detect only',
    'mode.abortAll': 'Abort all',
    'mode.abortOne': 'Abort one at a time',
    'in.processes': 'Processes',
    'in.resources': 'Resource types',
    'in.available': 'Available',
    'in.matrix': 'Allocation and Request',
    'in.allocShort': 'Alloc',
    'in.reqShort': 'Req',
    'in.alloc': 'Allocation of {p} for {r}',
    'in.reqCell': 'Request of {p} for {r}',
    'in.availCell': 'Available {r}',
    'in.hint':
      'Values 0–20, up to 6 processes and 4 resource types. A request is capped at the total of that resource minus what the process already holds.',
  },
  'zh-TW': {
    start:
      '偵測看的是誰持有什麼（Allocation），以及此刻誰在等什麼（Request）。Available 為 ({avail})。',
    initNone: 'Work = Available = ({work})。每個行程都持有資源，所以還沒有任何行程被標記為完成。',
    init: 'Work = Available = ({work})。有 {free} 個行程什麼都沒持有，立刻標記為完成：它們不可能在環中。',
    initOne:
      'Work = Available = ({work})。有 {free} 個行程什麼都沒持有，立刻標記為完成：它不可能在環中。',
    'init.again': '在縮小後的系統上再執行一次偵測。Work = ({work})；已有 {free} 個行程視為完成。',
    'init.againOne':
      '在縮小後的系統上再執行一次偵測。Work = ({work})；已有 {free} 個行程視為完成。',
    'scan.ok':
      'P{n}：Request ({req}) ≤ Work ({work})。假設它拿到想要的並完成：釋放 ({release})，Work 變成 ({newWork})。',
    'scan.fail': 'P{n}：Request ({req}) 不 ≤ Work ({work})。先跳過。',
    'end.free': '每個行程都能完成（順序 {seq}）。這個狀態中沒有死結。',
    'end.freeNone': '沒有任何行程持有資源，所以全部一開始就標記為完成。這個狀態中沒有死結。',
    'marker.victim': '中止 P{n}',
    'end.deadlock':
      '沒有任何未完成的行程能繼續。死結的行程：{set}。它們都在等同一個集合裡其他行程持有的資源。',
    'rec.abortAll':
      '復原：中止所有死結的行程（{set}）。它們釋放 ({release})，Available 變成 ({avail})。簡單，但會丟掉它們全部已做的工作。',
    'rec.victim':
      '復原：中止犧牲者 P{n}，它持有最多資源單位（{held}）。它釋放 ({release})；Available 變成 ({avail})。',
    'rec.victimTie':
      '復原：中止犧牲者 P{n}，它持有最多資源單位（{held}，與 {tied} 一樣多；平手時選編號最小的）。它釋放 ({release})；Available 變成 ({avail})。',
    'rec.done': '偵測不再發現死結。中止 {count} 個行程後復原：{set}。',
    'rec.doneOne': '偵測不再發現死結。中止 {count} 個行程後復原：{set}。',
    'rec.still': '仍然死結：{set}。選下一個犧牲者。',
    'verdict.free': '沒有死結',
    'verdict.deadlock': '死結',
    'verdict.recovered': '死結已復原',
    'mx.alloc': 'Allocation（已配置）',
    'mx.request': 'Request（請求）',
    'mx.avail': 'Available（可用）',
    'mx.work': 'Work',
    'mx.proc': '行程',
    'order.title': '找到的完成順序',
    'order.none': '尚無',
    'order.noneFinal': '沒有任何行程',
    'dead.title': '死結的集合',
    'aborted.title': '已中止',
    'rec.label': '復原方式',
    'mode.none': '只偵測',
    'mode.abortAll': '全部中止',
    'mode.abortOne': '一次中止一個',
    'in.processes': '行程數',
    'in.resources': '資源種類數',
    'in.available': 'Available（可用）',
    'in.matrix': 'Allocation 與 Request',
    'in.allocShort': '配置',
    'in.reqShort': '請求',
    'in.alloc': '{p} 對 {r} 的配置',
    'in.reqCell': '{p} 對 {r} 的請求',
    'in.availCell': '可用的 {r}',
    'in.hint':
      '數值 0–20，最多 6 個行程與 4 種資源。請求量最多是該資源的總數減去行程已持有的數量。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
