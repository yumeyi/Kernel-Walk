import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.load':
      'A program executes a load instruction. We follow one word from RAM into the CPU. The CPU, a cache, a system bus and main memory take part.',
    'init.device':
      'A driver asks a disk controller to read 4 blocks. Here the CPU will copy the data from the controller’s local buffer into memory itself.',
    'init.dma':
      'The same disk read, but the controller has a DMA (direct memory access) engine and moves the data into main memory without the CPU.',
    'load.issue': 'The CPU executes `mov eax, [addr]`: it needs the word at a memory address.',
    'load.cache':
      'It looks in the cache first. The word is not there (a miss), so the request must go out to main memory.',
    'load.addr':
      'The CPU puts the address on the system bus; the memory controller picks it up and starts the RAM access.',
    'load.data':
      'The data travels back over the bus and is stored in the cache (a whole cache line, not just one word).',
    'load.done':
      'The word is delivered to the register and the instruction finishes. A later load of the same word will hit in the cache.',
    'device.cmd':
      'The driver writes a command and the block number into the controller’s registers. The registers are reached through ordinary stores on the bus (memory-mapped I/O).',
    'device.free':
      'The controller has its own processor and runs on its own. The CPU is free to run other programs.',
    'device.fill1':
      'The controller moves the data from the device into its local buffer: 2 of 4 blocks so far.',
    'device.fill2': 'All 4 blocks are in the local buffer. Nothing is in main memory yet.',
    'device.irq':
      'The controller raises an interrupt: the data is ready. The CPU stops its current work and runs the driver’s interrupt handler.',
    'device.copy1':
      'The handler copies the data from the controller’s buffer, over the bus, into main memory: 2 of 4 blocks. The CPU does every copy.',
    'device.copy2':
      'The last blocks are copied. For a large transfer, this copying keeps the CPU busy for a long time.',
    'device.done':
      'The handler returns and the CPU goes back to its program. DMA (next scenario) removes the copying.',
    'dma.setup':
      'The driver writes the block number, the destination address in RAM and a start command into the controller.',
    'dma.free': 'The CPU returns to other work immediately.',
    'dma.fill': 'The controller reads the 4 blocks from the device into its local buffer.',
    'dma.move1':
      'The DMA engine writes the data straight to main memory over the bus: 2 of 4 blocks. The CPU is not involved.',
    'dma.move2':
      'All 4 blocks are in memory. The CPU and DMA compete only for bus and memory bandwidth (“cycle stealing”).',
    'dma.irq':
      'Only now does the controller interrupt the CPU, once, to say the whole transfer is complete.',
    'dma.done':
      'The handler marks the request finished. The CPU never moved the data itself; it was told only once, at the end.',
    'scenario.label': 'Scenario',
    'scenario.load': 'Memory load',
    'scenario.device': 'Device read (CPU copies)',
    'scenario.dma': 'Device read (DMA)',
    'phase.title': 'Stages',
    'phase.issue': 'Issue',
    'phase.transfer': 'Transfer',
    'phase.complete': 'Complete',
    'part.cpu': 'CPU',
    'part.cache': 'Cache',
    'part.bus': 'System bus',
    'diagram.label':
      'The CPU with its cache, main memory and the device controllers, all connected by the system bus; arrows show the current transfer.',
    'part.mem': 'Main memory',
    'part.ctrl': 'Device controller',
    'part.dev': 'Device (disk)',
    'ctrl.buffer': 'Local buffer: {n}/4 blocks',
    'mem.filled': 'Filled: {n}/4 blocks',
    'bus.carrying': 'carrying: {what}',
    'moving.address': 'an address',
    'moving.data': 'data',
    'moving.command': 'a command',
    'cpu.free': 'free to run other programs',
    'cpu.busy': 'busy with this operation',
    'irq.on': 'interrupt line raised',
  },
  'zh-TW': {
    'init.load':
      '程式執行一個載入指令。我們跟著一個字組從 RAM 進到 CPU。參與的有 CPU、快取、系統匯流排與主記憶體。',
    'init.device':
      '驅動程式要求磁碟控制器讀取 4 個區塊。這裡由 CPU 自己把資料從控制器的區域緩衝區複製到記憶體。',
    'init.dma':
      '同樣的磁碟讀取，但控制器有 DMA（直接記憶體存取）引擎，不需要 CPU 就能把資料搬進主記憶體。',
    'load.issue': 'CPU 執行 `mov eax, [addr]`：它需要某個記憶體位址上的字組。',
    'load.cache': '它先查快取。字組不在那裡（未命中），所以要求必須送到主記憶體。',
    'load.addr': 'CPU 把位址放到系統匯流排上；記憶體控制器接收並開始存取 RAM。',
    'load.data': '資料經匯流排送回來，存進快取（是整條 cache line，而不只是一個字組）。',
    'load.done': '字組交給暫存器，指令完成。之後再載入同一個字組就會命中快取。',
    'device.cmd':
      '驅動程式把命令與區塊編號寫進控制器的暫存器。暫存器是透過匯流排上的一般 store 存取的（記憶體映射 I/O）。',
    'device.free': '控制器有自己的處理器，獨立運作。CPU 可以自由地去執行其他程式。',
    'device.fill1': '控制器把資料從裝置搬進它的區域緩衝區：目前 4 個區塊中的 2 個。',
    'device.fill2': '4 個區塊都在區域緩衝區裡了，主記憶體裡還什麼都沒有。',
    'device.irq': '控制器發出中斷：資料準備好了。CPU 停下手邊的工作，執行驅動程式的 ISR。',
    'device.copy1':
      '處理常式把資料從控制器的緩衝區經匯流排複製到主記憶體：4 個區塊中的 2 個。每一次複製都由 CPU 做。',
    'device.copy2': '最後的區塊也複製完了。傳輸量大時，這種複製會讓 CPU 忙很久。',
    'device.done': '處理常式返回，CPU 回到它的程式。DMA（下一個情境）可以省去複製。',
    'dma.setup': '驅動程式把區塊編號、RAM 中的目的位址與開始命令寫進控制器。',
    'dma.free': 'CPU 立刻回去做其他工作。',
    'dma.fill': '控制器把 4 個區塊從裝置讀進它的區域緩衝區。',
    'dma.move1': 'DMA 引擎經匯流排把資料直接寫進主記憶體：4 個區塊中的 2 個。CPU 完全沒有參與。',
    'dma.move2':
      '4 個區塊都在記憶體裡了。CPU 與 DMA 只會競爭匯流排與記憶體的頻寬（「週期竊取」）。',
    'dma.irq': '到這時控制器才中斷 CPU 一次，告訴它整個傳輸完成了。',
    'dma.done': '處理常式把這個要求標為完成。CPU 全程沒有親自搬資料，只在最後被通知一次。',
    'scenario.label': '情境',
    'scenario.load': '記憶體載入',
    'scenario.device': '裝置讀取（CPU 複製）',
    'scenario.dma': '裝置讀取（DMA）',
    'phase.title': '階段',
    'phase.issue': '發出',
    'phase.transfer': '傳輸',
    'phase.complete': '完成',
    'part.cpu': 'CPU',
    'part.cache': '快取',
    'part.bus': '系統匯流排',
    'diagram.label':
      'CPU 與其快取、主記憶體與各裝置控制器，全部經由系統匯流排相連；箭頭表示目前的傳輸。',
    'part.mem': '主記憶體',
    'part.ctrl': '裝置控制器',
    'part.dev': '裝置（磁碟）',
    'ctrl.buffer': '區域緩衝區：{n}/4 個區塊',
    'mem.filled': '已填入：{n}/4 個區塊',
    'bus.carrying': '傳送中：{what}',
    'moving.address': '位址',
    'moving.data': '資料',
    'moving.command': '命令',
    'cpu.free': '可自由執行其他程式',
    'cpu.busy': '忙於這項操作',
    'irq.on': '中斷線已拉起',
  },
});

export type StringKey = keyof (typeof strings)['en'];
