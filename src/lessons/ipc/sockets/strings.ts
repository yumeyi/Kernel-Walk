import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.tcp':
      'A client wants to talk to a server over TCP on one machine (or across a network). A socket is an endpoint of communication, used through a file descriptor. The server prepares a listening endpoint; the client connects to it.',
    'init.udp':
      'The same exchange with UDP: no connection, no stream — each message is an independent datagram.',
    'tcp.sSocket':
      'Server: socket(AF_INET, SOCK_STREAM) creates a socket and returns descriptor 3. It is just an unnamed endpoint so far.',
    'tcp.sBind':
      'Server: bind() gives the socket a local address: an IP address and a port number (here 127.0.0.1:5050). The port is how clients find the service.',
    'tcp.sListen':
      'Server: listen() turns it into a passive, listening socket. The kernel will now complete connection handshakes on its behalf and queue up to the backlog of connections.',
    'tcp.sAccept':
      'Server: accept() BLOCKS until a client connects. Its result will be a new socket for that one connection; the listening socket stays available for more clients.',
    'tcp.cSocket':
      'Client: socket() creates its own endpoint (descriptor 3 in its own table). The client usually does not bind: the kernel picks a free port.',
    'tcp.cConnect':
      'Client: connect() asks to connect to 127.0.0.1:5050. The kernel starts the TCP three-way handshake by sending SYN.',
    'tcp.handshake':
      'The server’s kernel answers SYN-ACK, the client’s kernel sends ACK: the connection is established — before accept() has even returned. It waits in the listening socket’s accept queue, and the server sleeping in accept() is woken to take it.',
    'tcp.acceptReturns':
      'Server: accept() returns descriptor 4, a new socket for this client. Now two sockets exist on the server: 3 listens, 4 talks. (connect() on the client returned when the handshake completed.)',
    'tcp.cWrite':
      'Client: write() sends the request bytes into the connection. TCP delivers them reliably and in order, as a byte stream.',
    'tcp.sRead':
      'Server: read() on descriptor 4 receives the bytes. Because TCP is a stream, one read can return part of a message or several messages: the application must frame its messages.',
    'tcp.sWrite': 'Server: write() sends the reply.',
    'tcp.cRead': 'Client: read() receives the reply.',
    'tcp.cClose':
      'Client: close() ends its side; TCP sends a FIN and the connection enters FIN-WAIT-1. The descriptor is gone, but the kernel keeps the connection until the close completes.',
    'tcp.sEof':
      'The server’s kernel acknowledges the FIN at once (the client moves to FIN-WAIT-2), and the server’s next read() on descriptor 4 returns 0: the peer closed (end of file), the same convention as with pipes. Socket 4 is in CLOSE-WAIT: the peer is done, but this side could still write.',
    'tcp.sClose':
      'Server: close(4) sends the server’s own FIN; the connection waits for the last ACK (LAST-ACK). The listening socket continues to accept other clients, typically each in a new process, thread or event-loop entry.',
    'tcp.timeWait':
      'The client’s kernel acknowledges that FIN, and the server’s side of the connection is freed. The side that closed first, the client, now waits in TIME-WAIT for twice the maximum segment lifetime (60 s on Linux), so that delayed packets of this connection cannot be taken for part of a new one on the same ports. No line of the program runs here: the kernels do it.',
    'init.backlog':
      'What if connections arrive faster than the server accepts them? The kernel completes each handshake on its own and parks the connection in the listening socket’s accept queue; the backlog argument of listen() limits that queue.',
    'backlog.setup':
      'Server: socket(), bind() and listen(ls, 1), all before fork(), so the client cannot try to connect before listen(). With a backlog of 1, Linux queues up to 2 completed connections (backlog + 1). Larger values are capped at net.core.somaxconn (4096 by default since Linux 5.4).',
    'backlog.busy':
      'The server is busy (here: sleep(2)) and does not call accept(). Meanwhile the client process starts connecting.',
    'backlog.c1':
      'Client: connect() on socket 3. The server’s kernel answers the SYN by itself, the handshake completes, and connect() returns although the server program has not run a single line: the connection waits in the accept queue (1 of 2).',
    'backlog.c2':
      'Second connection, socket 4: again completed by the kernel. The accept queue is now full (2 of 2).',
    'backlog.c3':
      'Third connection, socket 5: the queue is full, so the server’s kernel silently drops the SYN. No error comes back; the client stays in SYN-SENT and connect() blocks.',
    'backlog.retry':
      'About 1 s later the client’s kernel sends the SYN again. The queue is still full, so it is dropped again. Since Linux 6.5 the first 5 retries come 1 s apart (net.ipv4.tcp_syn_linear_timeouts = 4 linear timeouts after the initial one), then the wait doubles; the linear retries are added to net.ipv4.tcp_syn_retries (6), so connect() fails with ETIMEDOUT after 10 retries, about 131 s.',
    'backlog.accept':
      'At 2 s the server calls accept(). A connection is already waiting, so accept() returns socket 4 at once, and the queue has room again (1 of 2).',
    'backlog.c3done':
      'The next SYN, just after 2 s, finds room: the handshake completes, the connection joins the queue (2 of 2) and the client’s third connect() returns about 2 s late. A server that cannot keep up makes new clients wait, and only once their retries run out do they fail.',
    'udp.sSocket': 'Server: socket(AF_INET, SOCK_DGRAM) creates a datagram socket.',
    'udp.sBind':
      'Server: bind() to a port so clients can address it. There is no listen() or accept(): there are no connections.',
    'udp.sRecv':
      'Server: recvfrom() blocks until a datagram arrives; it also tells the server where it came from.',
    'udp.cSocket':
      'Client (the child): socket() creates a datagram socket, descriptor 4 (3 is the server’s socket, inherited across fork()). No connect() is needed.',
    'udp.cSend':
      'Client: sendto() fires a datagram at the server’s address. There is no handshake, and no acknowledgment.',
    'udp.sGot':
      'Server: recvfrom() returns the whole datagram — message boundaries are preserved, unlike TCP’s byte stream.',
    'udp.sReply': 'Server: sendto() replies to the sender’s address.',
    'udp.cGot': 'Client: recvfrom() receives the reply.',
    'udp.lost':
      'Now suppose a datagram is lost in the network (or the server is not running). UDP does not retransmit or notify anyone.',
    'udp.noError':
      'The sender gets no error: sendto() succeeded locally. Applications that need reliability add their own timeouts and retries — or use TCP. UDP is used where speed and low latency matter more (DNS, streaming, games).',
    'scenario.label': 'Protocol',
    'scenario.tcp': 'TCP (stream)',
    'scenario.udp': 'UDP (datagram)',
    'scenario.backlog': 'Full accept queue',
    'phase.title': 'Stages',
    'phase.setup': 'Server setup',
    'phase.connect': 'Connection',
    'phase.talk': 'Data transfer',
    'phase.close': 'Closing',
    'side.server': 'Server',
    'side.client': 'Client',
    'st.none': '—',
    'st.created': 'socket created',
    'st.bound': 'bound to port',
    'st.listening': 'listening',
    'st.connecting': 'connecting',
    'st.established': 'connected',
    'st.peer-closed': 'peer closed',
    'st.fin-wait-1': 'closing: FIN sent',
    'st.fin-wait-2': 'half-closed: waiting for the peer’s FIN',
    'st.last-ack': 'FIN sent: waiting for the last ACK',
    'st.time-wait': 'waiting out delayed packets',
    'sock.lineClosed': 'connection of fd {fd} (closed): {st}',
    'sock.line': 'socket {fd}: {st}',
    'sock.lineInherited': 'socket {fd}: {st} (inherited from the parent)',
    'st.closed': 'closed',
    fds: 'descriptors',
    'fds.none': 'none',
    'blocked.accept': 'BLOCKED in accept()',
    'blocked.recvfrom': 'BLOCKED in recvfrom()',
    'blocked.connect': 'BLOCKED in connect()',
    'blocked.read': 'BLOCKED in read()',
    'blocked.sleep': 'busy in sleep(): not calling accept()',
    'accept.queue': 'accept queue: {n}',
    'accept.queueOf': 'accept queue: {n} of {max}',
    clock: 't ≈ {s} s',
    'wire.title': 'Network',
    'wire.idle': '(idle)',
    'wire.dgramOut': 'datagram “{msg}” →',
    'wire.dgramIn': '← datagram “{msg}”',
    'wire.dgramLost': 'datagram “{msg}” ✗ lost',
    'wire.synDropped': '{msg} → ✗ dropped (queue full)',
    'recv.title': 'Received',
    'panel.table': 'Call pairing (TCP)',
    'tbl.server': 'Server',
    'tbl.client': 'Client',
    'tbl.blocks': '(blocks)',
    'tbl.returns': 'returns',
    'panel.facts': 'TCP vs UDP',
    'f.tcp':
      'TCP: connection-oriented, reliable, ordered byte stream, flow and congestion control; one more descriptor per connection.',
    'f.udp':
      'UDP: connectionless, unreliable datagrams with message boundaries, no ordering guarantee, lower overhead and latency.',
    'f.addr':
      'An endpoint is identified by (protocol, IP address, port). Ports below 1024 are privileged on UNIX. Byte order on the wire is big-endian (htons/htonl).',
    'f.unix':
      'AF_UNIX sockets use a path name instead of an IP address and port — fast local IPC with the same API, and they can pass file descriptors.',
  },
  'zh-TW': {
    'init.tcp':
      '用戶端想透過 TCP 與伺服器溝通，不論是在同一台機器上或跨網路。socket 是通訊的端點，透過檔案描述子使用。伺服器準備好一個監聽的端點；用戶端連線到它。',
    'init.udp': '同樣的交談，但改用 UDP：沒有連線、沒有串流，每個訊息都是獨立的資料報。',
    'tcp.sSocket':
      '伺服器：socket(AF_INET, SOCK_STREAM) 建立一個 socket 並回傳描述子 3。到目前為止它只是一個沒有名稱的端點。',
    'tcp.sBind':
      '伺服器：bind() 為 socket 指定本地位址：一個 IP 位址與一個埠號（這裡是 127.0.0.1:5050）。用戶端靠埠號找到這項服務。',
    'tcp.sListen':
      '伺服器：listen() 把它變成被動的、監聽的 socket。核心現在會代替它完成連線的交握，並最多排入 backlog 個連線。',
    'tcp.sAccept':
      '伺服器：accept() 會「阻塞」，直到有用戶端連上來。它的結果是代表那一個連線的新 socket；監聽的 socket 繼續供更多用戶端使用。',
    'tcp.cSocket':
      '用戶端：socket() 建立自己的端點（在它自己的表中是描述子 3）。用戶端通常不 bind：由核心挑一個空閒的埠。',
    'tcp.cConnect':
      '用戶端：connect() 要求連到 127.0.0.1:5050。核心送出 SYN，開始 TCP 的三向交握。',
    'tcp.handshake':
      '伺服器的核心回應 SYN-ACK，用戶端的核心再送 ACK：連線建立完成，這甚至發生在 accept() 返回之前。連線在監聽 socket 的 accept 佇列中等待，睡在 accept() 裡的伺服器會被喚醒來取走它。',
    'tcp.acceptReturns':
      '伺服器：accept() 回傳描述子 4，這是代表這位用戶端的新 socket。現在伺服器上有兩個 socket：3 在監聽，4 在交談。（用戶端的 connect() 在交握完成時就返回了。）',
    'tcp.cWrite':
      '用戶端：write() 把要求的位元組送進連線。TCP 以位元組串流的形式，可靠且依序地遞送它們。',
    'tcp.sRead':
      '伺服器：對描述子 4 做 read() 收到位元組。因為 TCP 是串流，一次 read 可能只回傳訊息的一部分，也可能包含好幾個訊息：應用程式必須自己切分訊息。',
    'tcp.sWrite': '伺服器：write() 送出回覆。',
    'tcp.cRead': '用戶端：read() 收到回覆。',
    'tcp.cClose':
      '用戶端：close() 結束它這一端；TCP 送出 FIN，連線進入 FIN-WAIT-1。描述子已經不在了，但核心會保留這個連線，直到關閉完成。',
    'tcp.sEof':
      '伺服器的核心立刻確認這個 FIN（用戶端進入 FIN-WAIT-2），伺服器對描述子 4 的下一次 read() 回傳 0：對方已關閉（檔案結尾），和 pipe 是同樣的慣例。socket 4 處於 CLOSE-WAIT：對方已經結束，但這一端仍可以寫。',
    'tcp.sClose':
      '伺服器：close(4) 送出伺服器自己的 FIN，連線等待最後的 ACK（LAST-ACK）。監聽 socket 繼續接受其他用戶端，通常每個用戶端交給新的行程、執行緒或事件迴圈的一個項目處理。',
    'tcp.timeWait':
      '用戶端的核心確認那個 FIN，伺服器這一端的連線就被釋放。先關閉的一方，也就是用戶端，現在要在 TIME-WAIT 等待兩倍的最大區段存活時間（Linux 為 60 秒），讓這個連線延遲的封包不會被誤認為同一組埠上新連線的一部分。這一步程式沒有執行任何一行：是兩邊的核心在處理。',
    'init.backlog':
      '如果連線來得比伺服器 accept 得快會怎樣？核心自己完成每一次交握，把連線放進監聽 socket 的 accept 佇列；listen() 的 backlog 參數限制這個佇列的長度。',
    'backlog.setup':
      '伺服器：在 fork() 之前就完成 socket()、bind() 與 listen(ls, 1)，所以用戶端不可能在 listen() 之前連線。backlog 為 1 時，Linux 最多排入 2 個已完成的連線（backlog + 1）。更大的值會被限制在 net.core.somaxconn（Linux 5.4 起預設 4096）。',
    'backlog.busy':
      '伺服器正在忙（這裡是 sleep(2)），沒有呼叫 accept()。同時，用戶端行程開始連線。',
    'backlog.c1':
      '用戶端：對 socket 3 呼叫 connect()。伺服器的核心自己回應 SYN、完成交握，雖然伺服器程式一行都還沒執行，connect() 就返回了：連線在 accept 佇列中等待（1／2）。',
    'backlog.c2': '第二個連線，socket 4：同樣由核心完成。accept 佇列現在滿了（2／2）。',
    'backlog.c3':
      '第三個連線，socket 5：佇列已滿，伺服器的核心默默丟掉 SYN。不會有任何錯誤傳回；用戶端停在 SYN-SENT，connect() 阻塞。',
    'backlog.retry':
      '約 1 秒後，用戶端的核心再送一次 SYN。佇列還是滿的，所以又被丟掉。Linux 6.5 起，前 5 次重送都相隔 1 秒（net.ipv4.tcp_syn_linear_timeouts＝4：初始逾時之外再加 4 次線性逾時），之後等待時間加倍；線性重送是加在 net.ipv4.tcp_syn_retries（6）之上的，所以共重送 10 次、約 131 秒後，connect() 才以 ETIMEDOUT 失敗。',
    'backlog.accept':
      '在 2 秒時伺服器呼叫 accept()。已經有連線在等，所以 accept() 立刻回傳 socket 4，佇列又有空位（1／2）。',
    'backlog.c3done':
      '2 秒過後不久的下一個 SYN 找到空位：交握完成，連線進入佇列（2／2），用戶端的第三個 connect() 晚了約 2 秒才返回。跟不上的伺服器會讓新的用戶端等待，直到重送次數用完才會失敗。',
    'udp.sSocket': '伺服器：socket(AF_INET, SOCK_DGRAM) 建立資料報 socket。',
    'udp.sBind':
      '伺服器：bind() 到某個埠，讓用戶端能定址它。沒有 listen() 或 accept()：因為沒有連線。',
    'udp.sRecv': '伺服器：recvfrom() 阻塞到有資料報到達；它也會告訴伺服器資料報是從哪裡來的。',
    'udp.cSocket':
      '用戶端（子行程）：socket() 建立資料報 socket，描述子為 4（3 是 fork() 時繼承來的伺服器 socket）。不需要 connect()。',
    'udp.cSend': '用戶端：sendto() 把資料報射向伺服器的位址。沒有交握，也沒有確認。',
    'udp.sGot': '伺服器：recvfrom() 回傳完整的資料報，保留訊息邊界，這點和 TCP 的位元組串流不同。',
    'udp.sReply': '伺服器：sendto() 回覆到寄送者的位址。',
    'udp.cGot': '用戶端：recvfrom() 收到回覆。',
    'udp.lost':
      '現在假設有一個資料報在網路中遺失（或伺服器沒有在執行）。UDP 不會重傳，也不會通知任何人。',
    'udp.noError':
      '寄送者不會得到任何錯誤：sendto() 在本機端是成功的。需要可靠度的應用程式要自己加上逾時與重試，或改用 TCP。UDP 用在速度與低延遲比較重要的地方（DNS、串流、遊戲）。',
    'scenario.label': '協定',
    'scenario.tcp': 'TCP（串流）',
    'scenario.udp': 'UDP（資料報）',
    'scenario.backlog': 'accept 佇列已滿',
    'phase.title': '階段',
    'phase.setup': '伺服器設定',
    'phase.connect': '連線',
    'phase.talk': '資料傳輸',
    'phase.close': '關閉',
    'side.server': '伺服器',
    'side.client': '用戶端',
    'st.none': '—',
    'st.created': '已建立 socket',
    'st.bound': '已綁定埠',
    'st.listening': '監聽中',
    'st.connecting': '連線中',
    'st.established': '已連線',
    'st.peer-closed': '對方已關閉',
    'st.fin-wait-1': '關閉中：已送出 FIN',
    'st.fin-wait-2': '半關閉：等待對方的 FIN',
    'st.last-ack': '已送出 FIN：等待最後的 ACK',
    'st.time-wait': '等待延遲的封包消失',
    'sock.lineClosed': 'fd {fd} 的連線（已關閉）：{st}',
    'sock.line': 'socket {fd}：{st}',
    'sock.lineInherited': 'socket {fd}：{st}（繼承自父行程）',
    'st.closed': '已關閉',
    fds: '描述子',
    'fds.none': '沒有',
    'blocked.accept': '阻塞在 accept()',
    'blocked.recvfrom': '阻塞在 recvfrom()',
    'blocked.connect': '阻塞在 connect()',
    'blocked.read': '阻塞在 read()',
    'blocked.sleep': '忙於 sleep()：沒有呼叫 accept()',
    'accept.queue': 'accept 佇列：{n}',
    'accept.queueOf': 'accept 佇列：{n}／{max}',
    clock: 't ≈ {s} 秒',
    'wire.title': '網路',
    'wire.idle': '（閒置）',
    'wire.dgramOut': '資料報「{msg}」→',
    'wire.dgramIn': '←資料報「{msg}」',
    'wire.dgramLost': '資料報「{msg}」✗ 遺失',
    'wire.synDropped': '{msg} → ✗ 被丟棄（佇列已滿）',
    'recv.title': '已收到',
    'panel.table': '呼叫的配對（TCP）',
    'tbl.server': '伺服器',
    'tbl.client': '用戶端',
    'tbl.blocks': '（阻塞）',
    'tbl.returns': '返回',
    'panel.facts': 'TCP 與 UDP',
    'f.tcp': 'TCP：連線導向、可靠、依序的位元組串流，有流量與壅塞控制；每個連線多一個描述子。',
    'f.udp': 'UDP：無連線、不可靠的資料報，保留訊息邊界、不保證順序，overhead 與延遲較低。',
    'f.addr':
      '端點由（協定、IP 位址、埠）識別。在 UNIX 上，1024 以下的埠是特權埠。線路上的位元組順序是大端序（htons／htonl）。',
    'f.unix':
      'AF_UNIX socket 使用路徑名稱而不是 IP 位址與埠：同樣的 API，快速的本機 IPC，還能傳遞檔案描述子。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
