import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      '{n} processes have no shared clock and no shared memory; they can only exchange messages. Each keeps a counter L that starts at 0. The events happen in the order you see them drawn left to right, but the processes cannot observe that real-time order — only the messages connect them.',
    'step.init.one':
      '1 process has no other process to exchange messages with. It keeps a counter L that starts at 0; its events happen in the order you see them drawn left to right.',
    'step.local': 'Event {e} on process P{p} is local: L = L + 1 = {L}.',
    'step.send':
      'Event {e} on P{p} sends message {msg}: L = L + 1 = {L}, and the message carries this timestamp.',
    'step.recv':
      'Event {e} on P{p} receives {msg} (sent by {from} with timestamp {msgL}). Its own clock was {old}: L = max({old}, {msgL}) + 1 = {L}. A receive is always later than its send, so the clock may jump forward.',
    'step.recvMissing':
      'Event {e} on P{p} is a receive of a message that has not been sent yet — impossible in a real system — so it is treated as a local event: L = {L}.',
    'step.summary':
      'Ordering all events by (L, process id) gives: {order}. If an event x happened before an event y then L(x) < L(y), so this order respects every causal relation. But it also orders concurrent events (pairs here: {conc}; neither event can have caused the other, as the vector clocks show), and in {misleading} of those pairs the timestamps still make one look earlier. The converse does not hold: L(x) < L(y) does not mean that x happened before y.',
    'step.summaryNone':
      'Ordering all events by (L, process id) gives: {order}. If an event x happened before an event y then L(x) < L(y), so this order respects every causal relation. Here every pair of events is causally related — no two are concurrent — so nothing is ordered that did not really happen in that order. In general the converse does not hold: L(x) < L(y) does not mean that x happened before y.',
    'vc.label': 'Show vector clocks',
    'diagram.label':
      'Space–time diagram. Each horizontal line is a process, time runs left to right in the order the events happened, arrows are messages. Each event shows its Lamport timestamp.',
    'proc.label': 'P{p}',
    'table.caption': 'Events with their timestamps',
    'table.event': 'Event',
    'table.process': 'Process',
    'table.kind': 'Kind',
    'table.lamport': 'Lamport L',
    'table.vector': 'Vector clock',
    'kind.local': 'local',
    'kind.send': 'send',
    'kind.recv': 'receive',
    'order.label': 'Order by (L, process id): {order}',
    'pairs.label':
      'Concurrent pairs: {conc} — with different L values, so they look ordered: {misleading}',
    'panel.presets': 'Scenarios',
    'panel.inputs': 'Display',
  },
  'zh-TW': {
    'step.init':
      '{n} 個行程沒有共享的時鐘，也沒有共享記憶體；它們只能交換訊息。每個行程各有一個計數器 L，從 0 開始。事件發生的順序就是你看到的由左到右的順序，但行程觀察不到這個真實時間的順序——只有訊息把它們連在一起。',
    'step.local': '行程 P{p} 上的事件 {e} 是本地事件：L = L + 1 = {L}。',
    'step.send': 'P{p} 上的事件 {e} 傳送訊息 {msg}：L = L + 1 = {L}，訊息帶著這個時間戳記。',
    'step.recv':
      'P{p} 上的事件 {e} 收到 {msg}（由 {from} 傳送，時間戳記為 {msgL}）。它自己的時鐘原本是 {old}：L = max({old}, {msgL}) + 1 = {L}。接收一定晚於傳送，所以時鐘可能會往前跳。',
    'step.recvMissing':
      'P{p} 上的事件 {e} 接收一個還沒被傳送的訊息——在真實系統中不可能——所以當成本地事件處理：L = {L}。',
    'step.summary':
      '依 (L, 行程編號) 排序所有事件得到：{order}。如果事件 x 先於事件 y 發生，則 L(x) < L(y)，所以這個順序遵守每一個因果關係。但有 {conc} 對事件是並行的（如向量時鐘所示，彼此都不可能是對方的原因），其中 {misleading} 對的時間戳記仍然讓其中一個看起來比較早。反過來則不成立：L(x) < L(y) 不代表 x 先於 y 發生。',
    'step.summaryNone':
      '依 (L, 行程編號) 排序所有事件得到：{order}。如果事件 x 先於事件 y 發生，則 L(x) < L(y)，所以這個順序遵守每一個因果關係。這裡每一對事件都有因果關係，沒有並行的事件，所以這個順序不會排出實際上不存在的先後。一般而言反過來不成立：L(x) < L(y) 不代表 x 先於 y 發生。',
    'vc.label': '顯示向量時鐘',
    'diagram.label':
      '時空圖。每條水平線是一個行程，時間由左往右依事件發生的順序前進，箭頭是訊息。每個事件顯示它的 Lamport 時間戳記。',
    'proc.label': 'P{p}',
    'table.caption': '事件與它們的時間戳記',
    'table.event': '事件',
    'table.process': '行程',
    'table.kind': '種類',
    'table.lamport': 'Lamport L',
    'table.vector': '向量時鐘',
    'kind.local': '本地',
    'kind.send': '傳送',
    'kind.recv': '接收',
    'order.label': '依 (L, 行程編號) 的順序：{order}',
    'pairs.label': '並行的事件對：{conc}——其中 L 值不同、看起來有先後的：{misleading}',
    'panel.presets': '情境',
    'panel.inputs': '顯示',
  },
});

export type StringKey = keyof (typeof strings)['en'];
