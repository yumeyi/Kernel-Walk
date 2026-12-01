import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.atLeastOnce':
      'At-least-once: the client retransmits until it gets a reply; the server executes every request it receives. The server keeps no memory of past requests. The counter on the server starts at 0.',
    'init.atMostOnce':
      'At-most-once: every request carries a unique id and the server remembers the reply for each id. A retransmitted request is answered from that memory instead of being run again. (Exactly-once would additionally guarantee the call happens — impossible to guarantee with failures; see the lesson.)',
    'call.ok':
      'Call #{id} succeeds: request and reply both arrive. The server runs {op} once (counter {before} → {after}) and the client gets {reply}.',
    'call.lostRequest':
      'Call #{id}: the request is lost in the network. The client times out and retransmits; the retry arrives and runs {op} once (counter {before} → {after}). Both semantics give the right result here — a lost request is harmless to retry.',
    'call.lostReplyRerun':
      'Call #{id}: the request arrives and the server RUNS it, but the reply is lost. The client cannot tell that from a lost request, so it retransmits. The server has no memory, sees the request again and RUNS IT AGAIN (counter {before} → {after}). An increment was applied twice!',
    'call.lostReplyCached':
      'Call #{id}: the request arrives and the server runs it, but the reply is lost. The client retransmits the same id; the server finds it in its reply cache and returns the stored reply {reply} WITHOUT running it again (counter {before} → {after}). The increment happened exactly once.',
    'call.lostReplyRerunIdempotent':
      'Call #{id}: the request arrives and the server runs get(), but the reply is lost. The client retransmits and the server runs it again — because get() is read-only (idempotent), running it twice leaves the counter unchanged ({before} → {after}) and returns the same value {reply}.',
    'call.lostReplyCachedIdempotent':
      'Call #{id}: the request arrives and the server runs get(), but the reply is lost. The client retransmits the same id; the server answers from its reply cache with {reply} without running it again (counter {before} → {after}).',
    'sem.label': 'Semantics',
    'sem.atLeastOnce': 'At-least-once (retry)',
    'sem.atMostOnce': 'At-most-once (request ids)',
    'act.label': 'Operation',
    'op.increment': 'increment() — changes state',
    'op.getBalance': 'get() — read only (idempotent)',
    'fault.label': 'Network fault',
    'fault.none': 'none',
    'fault.lostRequest': 'request lost',
    'fault.lostReply': 'reply lost',
    'act.call': 'Make the call',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
    'stat.counter': 'Server counter',
    'stat.sees': 'Client received',
    'stat.messages': 'Messages sent',
    'stat.dups': 'Requests executed twice or more',
    'stat.none': '—',
    'calls.title': 'Executions per request id',
    'calls.none': '(no calls yet)',
    'calls.exec': '#{id}: executed {n}×',
    'panel.stub': 'Stubs and marshaling',
    'panel.bytes': 'Byte order',
    'stub.1':
      'The client stub has the same signature as the remote procedure. It packs (marshals) the arguments into a message, sends it, waits for the reply and unpacks the result.',
    'stub.2':
      'The server stub receives the message, unmarshals the arguments, calls the real procedure and marshals the result back.',
    'stub.3':
      'Stubs are normally generated from an interface definition (IDL: Sun RPC’s XDR, gRPC’s Protobuf, CORBA IDL) so both sides agree on the format.',
    'stub.4':
      'What cannot be hidden: latency, partial failure (the server or network can fail independently), pointers and shared state (arguments must be copied by value), and exactly what a retry means.',
    'bytes.in': 'Number to send',
    'bytes.big': 'Big-endian (network order)',
    'bytes.little': 'Little-endian (x86, ARM usually)',
    'bytes.misread': 'Read by a machine of the other byte order, the value becomes {v}',
    'bytes.note':
      'Machines store multi-byte numbers in different byte orders. A marshaling format fixes one order on the wire (network order = big-endian) and each side converts: htonl/ntohl.',
  },
  'zh-TW': {
    'init.atLeastOnce':
      '至少一次（at-least-once）：用戶端不斷重送，直到收到回覆；伺服器對它收到的每個請求都執行。伺服器不記得過去的請求。伺服器上的計數器從 0 開始。',
    'init.atMostOnce':
      '至多一次（at-most-once）：每個請求都帶有唯一的 id，伺服器記住每個 id 的回覆。重送的請求會由這份記憶直接回答，而不會再執行一次。（Exactly-once 還要額外保證呼叫「一定」發生，在有故障時是無法保證的，見課文。）',
    'call.ok':
      '呼叫 #{id} 成功：請求與回覆都到達。伺服器執行 {op} 一次（計數器 {before} → {after}），用戶端得到 {reply}。',
    'call.lostRequest':
      '呼叫 #{id}：請求在網路中遺失。用戶端逾時後重送；重送的請求抵達並執行 {op} 一次（計數器 {before} → {after}）。兩種語意在這裡都得到正確的結果，遺失的請求重送是無害的。',
    'call.lostReplyRerun':
      '呼叫 #{id}：請求抵達，伺服器「執行」了它，但回覆遺失了。用戶端無法分辨這與請求遺失有什麼不同，所以重送。伺服器沒有記憶，再次看到這個請求，就「再執行一次」（計數器 {before} → {after}）。遞增被套用了兩次！',
    'call.lostReplyCached':
      '呼叫 #{id}：請求抵達，伺服器執行了它，但回覆遺失了。用戶端以同一個 id 重送；伺服器在回覆快取中找到它，「不再執行」，直接回傳儲存的回覆 {reply}（計數器 {before} → {after}）。遞增剛好只發生一次。',
    'call.lostReplyRerunIdempotent':
      '呼叫 #{id}：請求抵達，伺服器執行了 get()，但回覆遺失了。用戶端重送，伺服器再執行一次——因為 get() 是唯讀（冪等）的，執行兩次也不會改變計數器（{before} → {after}），並回傳相同的值 {reply}。',
    'call.lostReplyCachedIdempotent':
      '呼叫 #{id}：請求抵達，伺服器執行了 get()，但回覆遺失了。用戶端以同一個 id 重送；伺服器直接從回覆快取回答 {reply}，不再重跑一次（計數器 {before} → {after}）。',
    'sem.label': '語意',
    'sem.atLeastOnce': '至少一次（重試）',
    'sem.atMostOnce': '至多一次（請求 id）',
    'act.label': '操作',
    'op.increment': 'increment()：會改變狀態',
    'op.getBalance': 'get()：唯讀（冪等）',
    'fault.label': '網路故障',
    'fault.none': '沒有',
    'fault.lostRequest': '請求遺失',
    'fault.lostReply': '回覆遺失',
    'act.call': '發出呼叫',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後繼續。',
    'stat.counter': '伺服器計數器',
    'stat.sees': '用戶端收到',
    'stat.messages': '已送出的訊息數',
    'stat.dups': '被執行兩次以上的請求',
    'stat.none': '—',
    'calls.title': '各請求 id 的執行次數',
    'calls.none': '（還沒有呼叫）',
    'calls.exec': '#{id}：執行了 {n} 次',
    'panel.stub': 'Stub 與 marshaling',
    'panel.bytes': '位元組順序',
    'stub.1':
      '用戶端 stub 的簽名與遠端程序相同。它把參數 marshal（打包，編組）成訊息、送出、等待回覆，再解開結果。',
    'stub.2':
      '伺服器 stub 接收訊息、解開（unmarshal）參數、呼叫真正的程序，再把結果 marshal 送回去。',
    'stub.3':
      'Stub 通常由介面定義語言（IDL：Sun RPC 的 XDR、gRPC 的 Protobuf、CORBA IDL）產生，使雙方對格式有共識。',
    'stub.4':
      '藏不住的東西：延遲、部分失效（伺服器與網路可能各自故障）、指標與共享狀態（參數必須以值複製），以及「重試」到底代表什麼。',
    'bytes.in': '要傳送的數字',
    'bytes.big': '大端序（網路順序）',
    'bytes.little': '小端序（x86、ARM 通常採用）',
    'bytes.misread': '如果被位元組順序相反的機器讀取，數值會變成 {v}',
    'bytes.note':
      '不同的機器以不同的位元組順序儲存多位元組的數字。marshaling 格式在線路上固定一種順序（網路順序 = 大端序），各端再自行轉換：htonl／ntohl。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
