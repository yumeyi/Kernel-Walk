import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init.cs':
      'Four clients depend on one server that holds the service and the data. Simple to build and manage — and the server is a single point of failure.',
    'step.init.p2p':
      'Five peers each store one content item and a replica of their neighbor’s. There is no central server: every peer is both client and server.',
    'step.init.asym':
      'An asymmetric cluster: node A runs the service while B is a hot standby that only monitors A with heartbeats and takes over if A stops answering.',
    'step.init.sym':
      'A symmetric cluster: three nodes all run the service for two users each and monitor one another, so all hardware is in use and any node can take over another’s users.',
    'step.fail.cs':
      '{node} fails. Every client loses the service immediately ({pct} % served): nothing can take its place.',
    'step.fail.p2p':
      '{node} fails. One failed peer loses nothing: an item becomes unavailable only when every peer holding a copy of it is down. Peers up: {n}; {pct} % of the items are available.',
    'step.fail.p2pLost':
      '{node} fails. {a}, the other peer holding the item it shared with {node}, is already down, so that item has no live copy left and is unavailable. Peers up: {n}; {pct} % of the items are available.',
    'step.fail.p2pLostTwo':
      '{node} fails. Its neighbors {a} and {b} are already down, so both items {node} shared with them have no live copy left and are unavailable. Peers up: {n}; {pct} % of the items are available.',
    'step.fail.asym':
      '{node}, the active node, fails. The service stops until the standby notices. The standby cannot know yet: it decides after missing {limit} heartbeats. Served now: {pct} %.',
    'step.fail.asymStandby':
      '{node}, the standby, fails. The active node keeps serving ({pct} %), but there is no backup left until {node} is repaired.',
    'step.fail.sym':
      '{node} fails. Its users lose service until the other nodes notice (next heartbeat). Served now: {pct} %.',
    'step.fail.symAll':
      '{node} fails, and it was the last node up: no node is left to notice or take over, so the service stops until a node is repaired. Served now: {pct} %.',
    'step.fail.symFull':
      '{node} fails. The surviving nodes are already full ({cap} users each) and cannot take over its users: served now {pct} %, until a node is repaired.',
    'step.repair': '{node} is repaired and rejoins. Served: {pct} %.',
    'step.fail.asymNoStandby':
      '{node}, the active node, fails. The standby is already down, so no node is left to take over and the service stops. Served now: {pct} %.',
    'step.fail.asymLast':
      '{node} fails too. The active node is already down, so no node is left to take over. Served now: {pct} %.',
    'step.repairTakeover':
      '{node} is repaired. The active node is still down, so no node provides the service and {node} starts it as the active node. Served: {pct} %.',
    'step.noStandby':
      'A heartbeat interval passes and the active node is still down. No standby is up to notice or to take over, so the service stays down.',
    'step.tick': 'A heartbeat interval passes. Nothing needs to change.',
    'step.tickDown.cs':
      'A heartbeat interval passes. Client–server has no failover: the server stays down until it is repaired, and {pct} % is served.',
    'step.tickDown.p2p':
      'A heartbeat interval passes. Peer-to-peer has no failover and no re-replication: an item without a live copy stays unavailable until a peer holding it is repaired. {pct} % of the items are available.',
    'step.tickDown.symNone':
      'A heartbeat interval passes. Every node is down, so no node can notice the failures or take over: {pct} % is served until a node is repaired.',
    'step.tickFull.sym':
      'A heartbeat interval passes. The surviving nodes already serve as many users as they can ({cap} each), so the rest stay without service until a node is repaired. Served: {pct} %.',
    'step.missed':
      'A heartbeat interval passes and the active node did not answer: missed {n} of {limit}. The standby waits — one lost message must not trigger a takeover (a false failover would put two active nodes on the same data).',
    'step.failover':
      'The standby has missed {limit} heartbeats and takes over: {node} is now active. Failover completes; served: {pct} %.',
    'step.detect':
      'The surviving nodes notice the failure at the heartbeat and take over its users, as far as their capacity allows. Served: {pct} %.',
    'step.badnode': 'This architecture has no such node: the request is ignored.',
    'step.alreadyDown': '{node} is already down.',
    'step.alreadyUp': '{node} is already up.',
    'arch.label': 'Architecture',
    'arch.cs': 'Client–server',
    'arch.p2p': 'Peer-to-peer',
    'arch.asym': 'Cluster: asymmetric',
    'arch.sym': 'Cluster: symmetric',
    'arch.cs.desc':
      'Clients request, one server provides. Easy to manage and secure; the server is a bottleneck and a single point of failure.',
    'arch.p2p.desc':
      'Every node is both client and server, sharing storage and work. Scales and survives failures; harder to manage and to keep consistent.',
    'arch.asym.desc':
      'One machine works, another waits (hot standby) and watches. Simple failover, but half the hardware is idle.',
    'arch.sym.desc':
      'All machines work and watch each other. Uses all hardware and degrades gradually; needs software that can spread the load.',
    'col.nodes': 'Nodes',
    'node.up': 'up',
    'node.down': 'down',
    'node.active': 'active',
    'node.standby': 'standby',
    'node.undetected': 'failure not yet noticed',
    'meter.label': 'Service level: {served} of {total} {unit} served ({pct} %)',
    'unit.users': 'users',
    'unit.items': 'items',
    'spof.some': 'Single points of failure: {nodes}',
    'spof.single': 'Single point of failure: {nodes}',
    'spof.none':
      'No single point of failure by design: with all nodes healthy, no one node can take the service down alone.',
    'act.node': 'Node',
    'act.fail': 'Fail',
    'act.repair': 'Repair',
    'act.tick': 'Heartbeat interval passes',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
  },
  'zh-TW': {
    'step.init.cs':
      '四個用戶端倚賴一台持有服務與資料的伺服器。建置與管理都簡單——而伺服器是單點故障。',
    'step.init.p2p':
      '五個對等節點各儲存一個內容項目，以及鄰居那一份的副本。沒有中央伺服器：每個節點既是用戶端也是伺服器。',
    'step.init.asym':
      '非對稱叢集：節點 A 執行服務，B 是熱備援，只用心跳（heartbeat）監看 A，並在 A 不再回應時接手。',
    'step.init.sym':
      '對稱叢集：三個節點都為各兩位使用者執行服務並彼此監看，所以所有硬體都在使用，任何節點都能接手另一個節點的使用者。',
    'step.fail.cs': '{node} 失效。所有用戶端立刻失去服務（供應 {pct} %）：沒有東西能取代它。',
    'step.fail.p2p':
      '{node} 失效。單一節點失效不會遺失任何項目：只有某個項目的所有副本所在的節點都失效，它才無法取得。{n} 個節點正常，{pct} % 的項目可取得。',
    'step.fail.p2pLost':
      '{node} 失效。和 {node} 一起存放某個項目的另一個節點 {a} 已經失效，所以那個項目已經沒有正常的副本，無法取得。{n} 個節點正常，{pct} % 的項目可取得。',
    'step.fail.p2pLostTwo':
      '{node} 失效。它的鄰居 {a} 與 {b} 都已經失效，所以 {node} 和它們共同存放的兩個項目都沒有正常的副本，無法取得。{n} 個節點正常，{pct} % 的項目可取得。',
    'step.fail.asym':
      '主動節點 {node} 失效。服務會停擺，直到備援發現為止。備援還不能知道：它要在錯過 {limit} 次心跳之後才決定。目前供應：{pct} %。',
    'step.fail.asymStandby':
      '備援節點 {node} 失效。主動節點繼續服務（{pct} %），但在 {node} 修復之前已經沒有備援。',
    'step.fail.sym':
      '{node} 失效。它的使用者失去服務，直到其他節點發現（下一次心跳）。目前供應：{pct} %。',
    'step.fail.symAll':
      '{node} 失效，而且它是最後一個正常的節點：沒有節點能發現失效或接手，服務停擺，直到有節點修復。目前供應：{pct} %。',
    'step.fail.symFull':
      '{node} 失效。剩下的節點已經滿載（每台 {cap} 位使用者），無法接手它的使用者；目前供應 {pct} %，直到有節點修復。',
    'step.repair': '{node} 修復並重新加入。供應：{pct} %。',
    'step.fail.asymNoStandby':
      '主動節點 {node} 失效。備援早已失效，沒有節點可以接手，服務停擺。目前供應：{pct} %。',
    'step.fail.asymLast':
      '{node} 也失效了。主動節點早已失效，所以已經沒有節點可以接手。目前供應：{pct} %。',
    'step.repairTakeover':
      '{node} 修復了。主動節點仍然失效，沒有任何節點在提供服務，所以 {node} 直接啟動服務，成為主動節點。供應：{pct} %。',
    'step.noStandby':
      '一個心跳間隔過去，主動節點仍然失效。沒有正常的備援能發現它或接手，所以服務持續停擺。',
    'step.tick': '一個心跳間隔過去。沒有東西需要改變。',
    'step.tickDown.cs':
      '一個心跳間隔過去。主從式架構沒有 failover：伺服器在修復之前一直失效，供應 {pct} %。',
    'step.tickDown.p2p':
      '一個心跳間隔過去。對等式架構沒有 failover，也不會重新複製：沒有正常副本的項目，要等存放它的節點修復才能取得。{pct} % 的項目可取得。',
    'step.tickDown.symNone':
      '一個心跳間隔過去。所有節點都已失效，沒有節點能發現失效或接手：在有節點修復之前，供應 {pct} %。',
    'step.tickFull.sym':
      '一個心跳間隔過去。存活的節點已經滿載（每台 {cap} 位使用者），無法再接手，其餘使用者要等節點修復。供應：{pct} %。',
    'step.missed':
      '一個心跳間隔過去，主動節點沒有回應：錯過 {n} / {limit} 次。備援繼續等待——掉一個訊息不該觸發接手（錯誤的 failover 會讓兩個主動節點使用同一份資料）。',
    'step.failover':
      '備援已錯過 {limit} 次心跳並接手：現在 {node} 是主動節點。failover 完成；供應：{pct} %。',
    'step.detect':
      '存活的節點在心跳時發現失效，並在容量允許的範圍內接手它的使用者。供應：{pct} %。',
    'step.badnode': '這個架構沒有這個節點：忽略這個要求。',
    'step.alreadyDown': '{node} 已經失效。',
    'step.alreadyUp': '{node} 已經正常。',
    'arch.label': '架構',
    'arch.cs': '主從式',
    'arch.p2p': '對等式',
    'arch.asym': '叢集：非對稱',
    'arch.sym': '叢集：對稱',
    'arch.cs.desc':
      '用戶端提出要求，由一台伺服器提供。容易管理與保護；伺服器是瓶頸，也是單點故障。',
    'arch.p2p.desc':
      '每個節點既是用戶端也是伺服器，共享儲存與工作。可擴充、能承受失效；較難管理，也較難維持一致。',
    'arch.asym.desc':
      '一台機器工作，另一台等候（熱備援）並監看。failover 很簡單，但有一半的硬體閒置。',
    'arch.sym.desc': '所有機器都工作並互相監看。使用到所有硬體，能逐步降級；需要能分散負載的軟體。',
    'col.nodes': '節點',
    'node.up': '正常',
    'node.down': '失效',
    'node.active': '主動',
    'node.standby': '備援',
    'node.undetected': '尚未被發現的失效',
    'meter.label': '服務水準：{total} 個{unit}中供應 {served} 個（{pct} %）',
    'unit.users': '使用者',
    'unit.items': '項目',
    'spof.some': '單點故障：{nodes}',
    'spof.single': '單點故障：{nodes}',
    'spof.none': '架構上沒有單點故障：所有節點都正常時，任何單一節點都無法獨自讓服務停擺。',
    'act.node': '節點',
    'act.fail': '使失效',
    'act.repair': '修復',
    'act.tick': '經過一個心跳間隔',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後再繼續。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
