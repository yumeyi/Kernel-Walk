import { defineStrings } from '@/i18n/I18nProvider';

export const networkPacketStrings = defineStrings({
  en: {
    'scenario.network-packet': 'Receive a network packet',
    'variant.blocking': 'Socket empty (wait for NIC)',
    'variant.ready': 'Packet already in RX buffer',
    'np.prog.srv': 'http-server',
    'np.lbl.net': 'TCP/IP stack',
    'np.lbl.rxq': 'Socket RX queue',
    'np.lbl.nicdrv': 'NIC driver',
    'np.ram.rx': 'RX ring / queue',
    'np.cell.empty': '0 bytes ready',
    'np.cell.ready': '1460 B ready',
    'np.cell.pkt': 'frame (1514 B)',
    'np.wait.sock': 'socket RX buffer (sk_sleep)',
    'np.obs.0':
      'Each recvfrom() call of the server with its return value; `-T` adds the time spent in it, so a call that blocked until a packet arrived stands out.',
    'np.obs.1':
      'TCP connections with internal details: bytes waiting in the receive queue (Recv-Q), round-trip time, congestion window.',
    'np.obs.2':
      'Interrupt counts of the network card, per receive queue and per CPU: with MSI-X each queue has its own vector.',
    'np.obs.3': 'The packets themselves as the network stack receives them.',
    'np.start.blk':
      'The server has accepted a connection (fd 4) and calls `recv(connfd, buf, 4096, 0)` to read the HTTP request from it.',
    'np.start.rdy':
      'A TCP segment already arrived earlier and sits in the kernel socket receive queue. The server calls `recv()`.',
    'np.trap': 'The `syscall` instruction switches CPU 0 to kernel mode (`SYS_recvfrom`).',
    'np.check.empty':
      'The kernel checks the socket receive queue: it is empty, so `sk_wait_data()` prepares to sleep.',
    'np.check.ready':
      'The kernel checks the socket receive queue and finds a 1,460-byte TCP segment ready.',
    'np.sleep.1':
      'The server joins the socket’s wait queue and becomes Waiting. `schedule()` switches CPU 0 to P2 from the ready queue.',
    'np.sleep.2':
      'The server joins the socket’s wait queue and becomes Waiting. CPU 0 has nothing else to run, so `schedule()` switches it to the idle task.',
    'np.dma':
      'A frame arrives over Ethernet: 1,514 bytes, carrying 1,460 bytes of TCP payload. The NIC writes it by DMA straight into a buffer of its receive ring in RAM; no CPU instruction copies it.',
    'np.irq':
      'The NIC raises an MSI-X interrupt over PCIe directly to CPU 0’s local APIC (bypassing the I/O APIC).',
    'np.napi':
      'The NIC’s interrupt handler runs with interrupts disabled and does almost nothing: it schedules NAPI polling, which runs later as a softirq. Under heavy traffic NAPI keeps polling the ring instead of taking one interrupt per packet.',
    'np.wake':
      'On the way out of the interrupt the softirq runs NAPI polling: the driver takes the frame from the ring, IP and TCP check it and append the payload to the socket’s receive queue, and `sk_data_ready()` wakes the server: Waiting becomes Ready.',
    'np.resume.1':
      'Waking the server usually preempts P2, so the scheduler switches CPU 0 to the server, which continues inside `tcp_recvmsg()` in kernel mode.',
    'np.resume.2':
      'The scheduler switches CPU 0 to the server, which continues inside `tcp_recvmsg()` in kernel mode.',
    'np.copy':
      'The CPU copies 1,460 bytes from the kernel socket buffer to the server’s user buffer (`skb_copy_datagram_iter()`).',
    'np.ret': '`sysret` returns to user mode with `RAX = 1460` (bytes received).',
    'np.done': 'The server now has the HTTP payload in its user buffer and processes the request.',
  },
  'zh-TW': {
    'scenario.network-packet': '接收網路封包',
    'variant.blocking': '緩衝區為空（等待網路卡）',
    'variant.ready': '封包已在接收緩衝區',
    'np.prog.srv': 'http-server',
    'np.lbl.net': 'TCP/IP 協定 stack',
    'np.lbl.rxq': 'Socket 接收佇列',
    'np.lbl.nicdrv': '網路卡驅動程式',
    'np.ram.rx': 'RX 環／佇列',
    'np.cell.empty': '0 位元組就緒',
    'np.cell.ready': '1460 B 就緒',
    'np.cell.pkt': '訊框（1514 B）',
    'np.wait.sock': 'socket 接收緩衝區（sk_sleep）',
    'np.obs.0':
      '列出伺服器的每一次 recvfrom() 呼叫與回傳值；`-T` 會附上每次呼叫花的時間，一直阻塞到封包抵達的呼叫會特別顯眼。',
    'np.obs.1':
      '列出 TCP 連線的內部細節：接收佇列裡等著被讀的位元組（Recv-Q）、來回時間、壅塞視窗。',
    'np.obs.2': '網路卡依接收佇列與 CPU 分列的中斷次數：使用 MSI-X 時每個佇列有自己的中斷向量。',
    'np.obs.3': '顯示網路 stack 收到的封包本身。',
    'np.start.blk':
      '伺服器已經接受一條連線（fd 4），呼叫 `recv(connfd, buf, 4096, 0)` 從中讀取 HTTP 請求。',
    'np.start.rdy': '一份 TCP 區段稍早已送達並留在核心的 socket 接收佇列裡；伺服器呼叫 `recv()`。',
    'np.trap': '`syscall` 指令把 CPU 0 切換到核心模式（`SYS_recvfrom`）。',
    'np.check.empty':
      '核心檢查 socket 接收佇列：目前為空，於是呼叫 `sk_wait_data()` 準備進入睡眠。',
    'np.check.ready': '核心檢查 socket 接收佇列，發現已經有一份 1,460 位元組的 TCP 區段就緒。',
    'np.sleep.1':
      '伺服器加入 socket 的等待佇列，變成等待狀態；`schedule()` 把 CPU 0 切給就緒佇列裡的 P2。',
    'np.sleep.2':
      '伺服器加入 socket 的等待佇列，變成等待狀態；CPU 0 沒有其他工作，`schedule()` 把它切到閒置任務。',
    'np.dma':
      '乙太網路訊框抵達：1,514 位元組，其中 1,460 位元組是 TCP 資料。網路卡以 DMA 把它直接寫進 RAM 中接收環（receive ring）的一個緩衝區，沒有任何 CPU 指令參與複製。',
    'np.irq': '網路卡透過 PCIe 送出 MSI-X 中斷給 CPU 0 的 local APIC（不經由 I/O APIC）。',
    'np.napi':
      '網路卡的 ISR（interrupt service routine，中斷處理常式）在中斷關閉下執行，幾乎什麼都不做：只排定 NAPI 輪詢，稍後以 softirq 執行。流量大時 NAPI 會持續輪詢接收環，而不是每個封包都觸發一次中斷。',
    'np.wake':
      '離開中斷時，softirq 執行 NAPI 輪詢：驅動程式從接收環取出訊框，IP 與 TCP 檢查後把資料附加到 socket 的接收佇列，再由 `sk_data_ready()` 喚醒伺服器：等待變成就緒。',
    'np.resume.1':
      '喚醒伺服器通常會搶占 P2，排程器因此把 CPU 0 切給伺服器，它在核心模式中從 `tcp_recvmsg()` 繼續執行。',
    'np.resume.2': '排程器把 CPU 0 切給伺服器，它在核心模式中從 `tcp_recvmsg()` 繼續執行。',
    'np.copy':
      'CPU 把 1,460 位元組從核心 socket 緩衝區複製到伺服器的使用者空間緩衝區（`skb_copy_datagram_iter()`）。',
    'np.ret': '`sysret` 返回使用者模式，`RAX = 1460`（收到的位元組數）。',
    'np.done': '伺服器已在使用者緩衝區拿到 HTTP 資料，接著處理這個請求。',
  },
});
