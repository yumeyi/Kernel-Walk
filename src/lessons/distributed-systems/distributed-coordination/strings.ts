import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'central.init':
      'No shared memory, so no semaphore. One process, P1, is chosen as coordinator and decides who enters the critical section. P3 and P2 will both want to enter.',
    'central.request':
      'P{p} sends REQUEST to the coordinator and waits for permission. Total messages: {total}.',
    'central.grant':
      'The critical section is free, so the coordinator replies GRANT and P{p} enters. Total messages: {total}.',
    'central.queue':
      'P{p} sends REQUEST, but P{holder} is inside. The coordinator queues it and sends no reply, so P{p} stays blocked. Total messages: {total}.',
    'central.release': 'P{p} leaves and sends RELEASE. Total messages: {total}.',
    'central.done':
      'P2 leaves and sends RELEASE to the coordinator. Each entry takes 3 messages (REQUEST, GRANT, RELEASE), independent of the number of processes, and total {total} for two entries. Fair (FIFO) and simple — but the coordinator is a single point of failure and a bottleneck, and if it crashes someone must be elected (see the bully algorithm).',
    'ra.init':
      'No coordinator. A process that wants the critical section asks every other process for permission, using Lamport timestamps (see the logical-clocks lesson) to decide conflicts. P2 and P3 request at the same time, with timestamps 3 and 5.',
    'ra.request':
      'P2 and P3 each broadcast REQUEST with their timestamps to the other n − 1 processes: {cnt} messages. Total messages: {total}.',
    'ra.reply':
      'The idle processes ({who}, {idle} in all) each answer OK to both. P3 receives P2’s request with the smaller timestamp (3 < 5), so it answers OK. P2 receives P3’s request (5 > 3) and defers its reply. Total messages: {total}.',
    'ra.replyOne':
      'The idle process {who} answers OK to both. P3 receives P2’s request with the smaller timestamp (3 < 5), so it answers OK. P2 receives P3’s request (5 > 3) and defers its reply. Total messages: {total}.',
    'ra.enter': 'P{p} has OK from all other {need} processes and enters the critical section.',
    'ra.exit': 'P2 leaves and sends the deferred OK to P3. Total messages: {total}.',
    'ra.done':
      'P3 leaves; it has no deferred reply to send. Each entry cost {per} = 2(n − 1) messages — more than the central scheme, but there is no coordinator. The weakness is that it needs *every* process to answer: one crashed process blocks everybody, so n points of failure instead of one.',
    'token.init':
      'The processes are arranged in a logical ring and one token circulates; only the holder may enter the critical section. P1 holds the token now; P2 and P3 want to enter.',
    'token.idle':
      'P{from} does not want the section, so it passes the token on to P{to} (1 message). Total messages: {total}.',
    'token.enter': 'P{p} holds the token and enters the critical section.',
    'token.pass':
      'P{from} leaves and passes the token to P{to} (1 message). Total messages: {total}.',
    'token.done':
      'P3 leaves. Nobody else is waiting, so in this variant P3 keeps the token until someone asks for it. No process waits more than {worst} = n − 1 token passes and there is no starvation. In this variant an entry costs at most n − 1 token passes plus the messages that carry the request to the holder (the demo leaves requests out). (In the classic version the token keeps circulating even when nobody wants it: 1 to ∞ messages per entry.) If the token is lost or its holder crashes, a recovery protocol must create a new one.',
    'bully.init':
      'The coordinator P{crashed} (the highest-numbered process) has crashed. P2 tries to contact it, gets no answer and starts an election. The bully algorithm gives priority to the highest process id.',
    'bully.election':
      'P{p} sends ELECTION to every process with a higher id ({to}): {cnt} messages. The live ones ({ok}) answer OK, which means “I am higher than you — I will take over”. Each of them starts its own election. Total messages: {total}.',
    'bully.electionOne':
      'P{p} sends ELECTION to every process with a higher id ({to}): {cnt} messages. The live one ({ok}) answers OK, which means “I am higher than you — I will take over”, and starts its own election. Total messages: {total}.',
    'bully.noanswer':
      'P{p} sends ELECTION to {to} ({cnt} messages) and nobody answers: there is no live process with a higher id. P{p} wins. Total messages: {total}.',
    'bully.noanswerOne':
      'P{p} sends ELECTION to {to} (1 message) and nobody answers: there is no live process with a higher id. P{p} wins. Total messages: {total}.',
    'bully.coord':
      'P{p} announces itself with COORDINATOR to all {cnt} lower processes. Total messages: {total}.',
    'bully.coordOne':
      'P{p} announces itself with COORDINATOR to the {cnt} lower process. Total messages: {total}.',
    'bully.done':
      'P{p} is the new coordinator: the highest-numbered live process always wins, which is why it is called the bully. Messages: {total}. In the worst case (the lowest process starts), the number of messages grows with the square of n.',
    'algo.label': 'Algorithm',
    'algo.central': 'Centralized',
    'algo.ricart': 'Ricart–Agrawala',
    'algo.token': 'Token ring',
    'algo.bully': 'Bully election',
    'n.label': 'Number of processes',
    'col.procs': 'Processes',
    'proc.title': 'P{p}',
    'st.idle': 'idle',
    'st.waiting': 'waiting',
    'st.cs': 'in the critical section',
    'st.down': 'crashed',
    'st.leader': 'coordinator',
    'st.electing': 'running an election',
    'st.yielded': 'gave way, awaiting COORDINATOR',
    'role.coord': 'coordinator',
    'role.token': 'holds the token',
    'role.leader': 'new coordinator',
    'msgs.label': 'Messages in this step',
    'msgs.none': 'none',
    'msg.line': '{count} × {label}: {from} → {to}',
    'msg.noted': '{label} ({note})',
    'note.smaller': 'P2 has the smaller timestamp',
    'note.deferred': 'the deferred reply',
    'to.all': 'all others',
    'metric.total': 'Messages so far',
    'cmp.title': 'Messages per critical-section entry for n = {n}',
    'cmp.central': 'Centralized: 3 (always)',
    'cmp.ricart': 'Ricart–Agrawala: 2(n − 1) = {v}',
    'cmp.token': 'Token ring (token stays put): at most n − 1 = {v} token passes, plus the request',
    'panel.inputs': 'Inputs',
  },
  'zh-TW': {
    'central.init':
      '沒有共享記憶體，所以沒有號誌可用。選一個行程 P1 當協調者，由它決定誰能進入臨界區。P3 與 P2 都會想進入。',
    'central.request': 'P{p} 向協調者送出 REQUEST，並等待許可。訊息總數：{total}。',
    'central.grant': '臨界區是空的，所以協調者回覆 GRANT，P{p} 進入。訊息總數：{total}。',
    'central.queue':
      'P{p} 送出 REQUEST，但 P{holder} 還在裡面。協調者把它排進佇列，不回覆，所以 P{p} 繼續被阻塞。訊息總數：{total}。',
    'central.release': 'P{p} 離開並送出 RELEASE。訊息總數：{total}。',
    'central.done':
      'P2 離開並送出 RELEASE 給協調者。每次進入 3 個訊息（REQUEST、GRANT、RELEASE），與行程數量無關，兩次進入總共 {total} 個。公平（先進先出）又簡單——但協調者是單點故障與瓶頸，它當機時必須選出新的協調者（見霸道選舉演算法）。',
    'ra.init':
      '沒有協調者。想進入臨界區的行程向其他每個行程要求許可，並以 Lamport 時間戳記（見邏輯時鐘那一課）決定衝突。P2 與 P3 同時提出要求，時間戳記分別是 3 與 5。',
    'ra.request':
      'P2 與 P3 各把帶著自己時間戳記的 REQUEST 廣播給其他 n − 1 個行程：{cnt} 個訊息。訊息總數：{total}。',
    'ra.reply':
      '{idle} 個閒置的行程（{who}）各自對兩者回答 OK。P3 收到時間戳記較小的 P2 要求（3 < 5），所以回答 OK。P2 收到 P3 的要求（5 > 3），延後回覆。訊息總數：{total}。',
    'ra.replyOne':
      '閒置的行程 {who} 對兩者回答 OK。P3 收到時間戳記較小的 P2 要求（3 < 5），所以回答 OK。P2 收到 P3 的要求（5 > 3），延後回覆。訊息總數：{total}。',
    'ra.enter': 'P{p} 收到其他全部 {need} 個行程的 OK，進入臨界區。',
    'ra.exit': 'P2 離開，並把延後的 OK 送給 P3。訊息總數：{total}。',
    'ra.done':
      'P3 離開；它沒有延後的回覆要送。每次進入花 {per} = 2(n − 1) 個訊息——比集中式多，但沒有協調者。弱點是它需要*每一個*行程都回答：一個行程當機就會擋住所有人，所以是 n 個故障點而不是一個。',
    'token.init':
      '行程排成一個邏輯環，一個權杖在其中循環；只有持有者能進入臨界區。P1 目前持有權杖；P2 與 P3 想進入。',
    'token.idle': 'P{from} 不想進入，所以把權杖傳給 P{to}（1 個訊息）。訊息總數：{total}。',
    'token.enter': 'P{p} 持有權杖，進入臨界區。',
    'token.pass': 'P{from} 離開，把權杖傳給 P{to}（1 個訊息）。訊息總數：{total}。',
    'token.done':
      'P3 離開。沒有其他行程在等，所以在這個變形中，P3 會一直留著權杖，直到有人要它。沒有行程等待超過 {worst} = n − 1 次權杖傳遞，不會發生飢餓（starvation）。在這個變形中，每次進入最多花 n − 1 次權杖傳遞，另加把要求送到持有者那裡的訊息（示範中省略了要求）。（在經典版本中，即使沒人想進入，權杖也會不停循環：每次進入花 1 到 ∞ 個訊息。）如果權杖遺失或持有者當機，還需要一個復原協定來產生新的權杖。',
    'bully.init':
      '協調者 P{crashed}（編號最高的行程）當機了。P2 試著聯絡它，沒有回應，於是開始選舉。霸道選舉演算法讓行程編號最高的優先。',
    'bully.election':
      'P{p} 對每個編號較高的行程（{to}）送出 ELECTION：{cnt} 個訊息。存活的（{ok}）回答 OK，意思是「我比你高——我來接手」。它們各自開始自己的選舉。訊息總數：{total}。',
    'bully.electionOne':
      'P{p} 對每個編號較高的行程（{to}）送出 ELECTION：{cnt} 個訊息。存活的 {ok} 回答 OK，意思是「我比你高——我來接手」，並開始自己的選舉。訊息總數：{total}。',
    'bully.noanswer':
      'P{p} 對 {to} 送出 ELECTION（{cnt} 個訊息），沒有人回答：沒有編號更高而存活的行程。P{p} 獲勝。訊息總數：{total}。',
    'bully.noanswerOne':
      'P{p} 對 {to} 送出 ELECTION（1 個訊息），沒有人回答：沒有編號更高而存活的行程。P{p} 獲勝。訊息總數：{total}。',
    'bully.coord': 'P{p} 以 COORDINATOR 向所有 {cnt} 個編號較低的行程宣告自己。訊息總數：{total}。',
    'bully.coordOne': 'P{p} 以 COORDINATOR 向 {cnt} 個編號較低的行程宣告自己。訊息總數：{total}。',
    'bully.done':
      'P{p} 是新的協調者：編號最高的存活行程永遠獲勝，所以才叫 bully（惡霸）。訊息：{total} 個。最壞的情況（由編號最低的行程發起）下，訊息數會隨 n 的平方成長。',
    'algo.label': '演算法',
    'algo.central': '集中式',
    'algo.ricart': 'Ricart–Agrawala',
    'algo.token': '權杖環',
    'algo.bully': '霸道選舉（bully）',
    'n.label': '行程數量',
    'col.procs': '行程',
    'proc.title': 'P{p}',
    'st.idle': '閒置',
    'st.waiting': '等待中',
    'st.cs': '在臨界區中',
    'st.down': '已當機',
    'st.leader': '協調者',
    'st.electing': '正在進行選舉',
    'st.yielded': '已讓位，等待 COORDINATOR',
    'role.coord': '協調者',
    'role.token': '持有權杖',
    'role.leader': '新的協調者',
    'msgs.label': '這一步的訊息',
    'msgs.none': '無',
    'msg.line': '{count} × {label}：{from} → {to}',
    'msg.noted': '{label}（{note}）',
    'note.smaller': 'P2 的時間戳記較小',
    'note.deferred': '先前延後的回覆',
    'to.all': '其餘所有行程',
    'metric.total': '目前為止的訊息數',
    'cmp.title': 'n = {n} 時，每次進入臨界區的訊息數',
    'cmp.central': '集中式：3（固定）',
    'cmp.ricart': 'Ricart–Agrawala：2(n − 1) = {v}',
    'cmp.token': '權杖環（權杖停在持有者處）：最多 n − 1 = {v} 次權杖傳遞，另加要求訊息',
    'panel.inputs': '輸入',
  },
});

export type StringKey = keyof (typeof strings)['en'];
