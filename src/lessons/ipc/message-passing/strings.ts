import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'code.sketchTitle':
      'mq.c (POSIX mq is an indirect mailbox with capacity ≥ 1: this setting is only sketched)',
    'step.init':
      'P sends messages; Q (and, with a mailbox, R) receives them. Choose how addressing, blocking and buffering work, then press send / receive and watch who has to wait.',
    'ok.sendWaiting':
      'P sends message {m} to {dest}. {to} was already blocked in receive(), so the message is handed over at once and {to} wakes up.',
    'ok.sendQueued':
      'P sends message {m} to {dest}; it is copied into the buffer ({n} queued) and P continues immediately — the receiver need not be ready.',
    'blk.sendRendezvous':
      'P sends message {m} to {dest}. Capacity is 0: there is no buffer, so P must wait for a receiver to arrive (a rendezvous). P is BLOCKED holding message {m}.',
    'blk.sendNoBuffer':
      'P sends message {m} to {dest}. Capacity is 0: there is no buffer, so P must wait until a receiver takes the message. P is BLOCKED holding message {m}. (Receive does not block here, so this is not a rendezvous: a receiver that comes too early just gets nothing.)',
    'blk.sendFull':
      'P sends message {m} to {dest}, but the buffer already holds {cap} messages. With a blocking send P is BLOCKED until a receiver makes room.',
    'no.sendFail':
      'P sends message {m}, but nobody is waiting and the buffer cannot take it. A non-blocking send does not wait: it fails (EAGAIN) and message {m} is not delivered; the program must retry or discard it.',
    'no.senderBlocked':
      'P is blocked sending message {m} and cannot do anything — including sending again — until a receiver takes it.',
    'no.notAddressed':
      'R cannot receive: with direct communication every message is addressed to Q by name. Only an indirect mailbox can be shared by several receivers.',
    'no.receiverBlocked':
      '{who} is blocked in receive() and cannot do anything else until a message arrives.',
    'ok.recvQueued': '{who} receives message {m} from the buffer.',
    'ok.recvQueuedUnblock':
      '{who} receives message {m} from the buffer. That frees a slot, so the blocked sender’s message {extra} goes in and P is unblocked.',
    'ok.recvRendezvous':
      '{who} receives message {m} directly from the blocked sender. Both processes are now ready to continue — that is the rendezvous.',
    'ok.recvFromBlocked':
      '{who} receives message {m} directly from the blocked sender with a non-blocking receive, and P can continue. Only the sender waited, so this is not a rendezvous.',
    'blk.recv':
      '{who} calls receive(), but no message is available. A blocking receive puts {who} to sleep until a message arrives.',
    'no.recvEmpty':
      '{who} calls receive(), but no message is available. A non-blocking receive returns immediately with “no message” (EAGAIN); the program must try again later.',
    'cfg.addressing': 'Addressing',
    'cfg.direct': 'Direct (send to Q)',
    'cfg.indirect': 'Indirect (mailbox MB)',
    'cfg.send': 'Blocking send',
    'cfg.recv': 'Blocking receive',
    'cfg.capacity': 'Capacity',
    'cap.0': '0 (no buffer)',
    'cap.2': '2 (bounded)',
    'cap.unbounded': 'unbounded',
    'act.send': 'P: send',
    'act.recvQ': 'Q: receive',
    'act.recvR': 'R: receive',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
    'proc.P': 'P (sender)',
    'proc.Q': 'Q (receiver)',
    'proc.R': 'R (second receiver)',
    'state.ready': 'ready',
    'state.blocked': 'BLOCKED',
    'link.direct': 'Link P → Q',
    'link.indirect': 'Mailbox MB',
    'link.empty': 'empty',
    'link.cap': 'capacity: {c}',
    'stat.delivered': 'Delivered',
    'stat.dropped': 'Not delivered',
    'stat.empties': 'Empty receives',
    'panel.compare': 'Design choices',
    'cmp.addr': 'Addressing',
    'cmp.addr.d':
      'Direct: send(Q, m) and receive(P, m) name each other; exactly one link. Indirect: messages go to a mailbox (port) that several processes can use; the mailbox can outlive them.',
    'cmp.sync': 'Synchronization',
    'cmp.sync.d':
      'Blocking (synchronous) send waits until the message is accepted; non-blocking (asynchronous) send returns at once. Blocking receive waits for a message; non-blocking receive returns a message or “none”. Both blocking with zero capacity = rendezvous.',
    'cmp.buf': 'Buffering',
    'cmp.buf.d':
      'Zero capacity: sender waits for the receiver. Bounded: sender waits only when the buffer is full. Unbounded: sender never waits — but memory use is unbounded too.',
    'cmp.vs': 'Versus shared memory',
    'cmp.vs.d':
      'Message passing is easier to get right (no shared state to protect) and works across machines, but each message costs system calls and copying. It is the right model for distributed systems.',
  },
  'zh-TW': {
    'code.sketchTitle': 'mq.c（POSIX mq 是容量 ≥ 1 的間接信箱：這個設定只是示意）',
    'step.init':
      'P 傳送訊息；Q（使用信箱時還有 R）接收它們。選擇定址、阻塞與緩衝的方式，然後按 send／receive，看誰必須等待。',
    'ok.sendWaiting':
      'P 把訊息 {m} 傳給 {dest}。{to} 已經阻塞在 receive() 中，所以訊息立刻被交給它，{to} 醒來。',
    'ok.sendQueued':
      'P 把訊息 {m} 傳給 {dest}；它被複製進緩衝區（共 {n} 個排隊中），P 立刻繼續，接收者不需要已經就緒。',
    'blk.sendRendezvous':
      'P 把訊息 {m} 傳給 {dest}。容量是 0：沒有緩衝區，所以 P 必須等接收者出現（會合，rendezvous）。P 在手上拿著訊息 {m} 的情況下「阻塞」。',
    'blk.sendNoBuffer':
      'P 把訊息 {m} 傳給 {dest}。容量是 0：沒有緩衝區，所以 P 必須等到有接收者取走訊息。P 在手上拿著訊息 {m} 的情況下「阻塞」。（這裡的 receive 不會阻塞，所以不算會合：太早來的接收者只會什麼都拿不到。）',
    'blk.sendFull':
      'P 把訊息 {m} 傳給 {dest}，但緩衝區已有 {cap} 個訊息。使用阻塞式 send 時，P 會「阻塞」，直到接收者騰出空間。',
    'no.sendFail':
      'P 傳送訊息 {m}，但沒有人在等，緩衝區也放不下。非阻塞式 send 不會等待：它失敗（EAGAIN），訊息 {m} 沒有送達；程式必須重試或放棄。',
    'no.senderBlocked': 'P 正阻塞在傳送訊息 {m}，在接收者取走它之前什麼都不能做，包括再傳送一次。',
    'no.notAddressed':
      'R 不能接收：直接通訊中，每個訊息都是以名稱寄給 Q 的。只有間接的信箱才能被多個接收者共用。',
    'no.receiverBlocked': '{who} 阻塞在 receive() 中，在訊息到達之前什麼都不能做。',
    'ok.recvQueued': '{who} 從緩衝區接收到訊息 {m}。',
    'ok.recvQueuedUnblock':
      '{who} 從緩衝區接收到訊息 {m}。這空出了一個位置，所以被阻塞的寄送者的訊息 {extra} 放了進去，P 解除阻塞。',
    'ok.recvRendezvous':
      '{who} 直接從被阻塞的寄送者接收到訊息 {m}。兩個行程現在都可以繼續，這就是會合。',
    'ok.recvFromBlocked':
      '{who} 以非阻塞的 receive 直接從被阻塞的寄送者取得訊息 {m}，P 可以繼續。只有寄送者等待過，所以這不是會合。',
    'blk.recv':
      '{who} 呼叫 receive()，但沒有可用的訊息。阻塞式 receive 會讓 {who} 睡眠，直到訊息到達。',
    'no.recvEmpty':
      '{who} 呼叫 receive()，但沒有可用的訊息。非阻塞式 receive 立刻回傳「沒有訊息」（EAGAIN）；程式必須稍後再試。',
    'cfg.addressing': '定址',
    'cfg.direct': '直接（寄給 Q）',
    'cfg.indirect': '間接（信箱 MB）',
    'cfg.send': '阻塞式 send',
    'cfg.recv': '阻塞式 receive',
    'cfg.capacity': '容量',
    'cap.0': '0（沒有緩衝區）',
    'cap.2': '2（有限）',
    'cap.unbounded': '無限',
    'act.send': 'P：send',
    'act.recvQ': 'Q：receive',
    'act.recvR': 'R：receive',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後繼續。',
    'proc.P': 'P（寄送者）',
    'proc.Q': 'Q（接收者）',
    'proc.R': 'R（第二個接收者）',
    'state.ready': '就緒',
    'state.blocked': '阻塞',
    'link.direct': '連結 P → Q',
    'link.indirect': '信箱 MB',
    'link.empty': '空',
    'link.cap': '容量：{c}',
    'stat.delivered': '已送達',
    'stat.dropped': '未送達',
    'stat.empties': '收不到訊息的 receive',
    'panel.compare': '設計上的選擇',
    'cmp.addr': '定址',
    'cmp.addr.d':
      '直接：send(Q, m) 與 receive(P, m) 彼此指名；恰好一條連結。間接：訊息送到一個信箱（port），多個行程都可以使用；信箱可以比行程活得更久。',
    'cmp.sync': '同步',
    'cmp.sync.d':
      '阻塞式（同步）send 會等到訊息被接受；非阻塞式（非同步）send 立刻返回。阻塞式 receive 會等訊息；非阻塞式 receive 回傳一個訊息或「沒有」。兩者都阻塞且容量為 0 = 會合。',
    'cmp.buf': '緩衝',
    'cmp.buf.d':
      '容量為零：寄送者等接收者。有限：只有緩衝區滿時寄送者才等。無限：寄送者永遠不必等，但記憶體用量也沒有上限。',
    'cmp.vs': '與共享記憶體比較',
    'cmp.vs.d':
      '訊息傳遞比較容易做對（沒有要保護的共享狀態），也能跨機器運作，但每個訊息都要付出系統呼叫與複製的成本。它是分散式系統的合適模型。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
