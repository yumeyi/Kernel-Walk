import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'method.group': 'Focused method',
    'method.polling': 'Polling',
    'method.interrupt': 'Interrupt-driven',
    'method.dma': 'DMA',
    'preset.label': 'Presets',

    'in.bytes': 'Transfer size (bytes)',
    'in.deviceTime': 'Device time per byte',
    'in.copyCost': 'Driver register write',
    'in.isrCost': 'ISR overhead per IRQ',
    'in.dmaSetup': 'DMA setup overhead',
    'in.unitBytes': 'B',
    'in.unitUs': 'µs',

    'diagram.label':
      'Side-by-side CPU and device timelines for polling, interrupt-driven I/O, and DMA over {maxTime} microseconds.',
    'lane.cpu': 'CPU',
    'lane.dev': 'Dev',
    'lane.dma': 'DMA',
    'summary.band': 'CPU I/O {cpuIo}/{total} µs ({pct}%) · {irqs} IRQ',
    'summary.bandPlural': 'CPU I/O {cpuIo}/{total} µs ({pct}%) · {irqs} IRQs',

    'seg.issue': 'Write B{b}',
    'seg.setup': 'DMA setup',
    'seg.poll': 'Poll',
    'seg.isr': 'ISR',
    'seg.other': 'Other work',
    'seg.transfer': 'B{b}',
    'seg.irq': 'IRQ',

    'legend.issue': 'Driver / DMA setup',
    'legend.poll': 'Busy-wait polling',
    'legend.isr': 'ISR overhead',
    'legend.other': 'CPU other work',
    'legend.dev': 'Device / DMA transfer',
    'legend.irq': 'Interrupt (IRQ)',

    'ctrl.label': 'Controller & signal state',
    'ctrl.status': 'STATUS',
    'ctrl.data': 'DATA-OUT',
    'ctrl.irq': 'IRQ',
    'ctrl.bytes': 'Bytes',
    'ctrl.dmaCount': 'DMA count',
    'ctrl.status.idle': 'IDLE',
    'ctrl.status.busy': 'BUSY',
    'ctrl.status.done': 'DONE',
    // this step covers raising the IRQ and the ISR clearing it
    'ctrl.irq.high': 'raised → cleared by ISR',
    'ctrl.irq.low': 'LOW',

    'metric.elapsed': 'Elapsed time',
    'metric.cpuIo': 'CPU on I/O',
    'metric.cpuFree': 'CPU free',
    'metric.irqs': 'Interrupts',

    'cmp.heading': 'All methods compared (µs)',
    'cmp.col.method': 'Method',
    'cmp.col.total': 'Total',
    'cmp.col.cpuIo': 'CPU I/O',
    'cmp.col.poll': 'Spin',
    'cmp.col.free': 'Free',
    'cmp.col.pct': 'I/O %',
    'cmp.col.irq': 'IRQs',
    'cmp.bestCpu': 'Lowest CPU I/O time: {method}',
    'cmp.fastest': 'Fastest wall-clock completion: {method}',

    'step.start': 'Ready to transfer {n} bytes using {method}.',
    'step.start.one': 'Ready to transfer 1 byte using {method}.',
    'step.poll.issue':
      'CPU writes B{byte} ({idx}/{total}) to data-out and sets CMD_READY ({cost} µs). Controller marks STATUS = BUSY.',
    'step.poll.wait':
      'Device transfers B{byte} ({deviceTime} µs). Meanwhile, the CPU spins reading STATUS & BUSY — wasting {deviceTime} µs before the next byte.',
    'step.poll.drain':
      'Device finishes the final byte B{byte} ({deviceTime} µs) while the CPU finishes polling STATUS. Done in {totalTime} µs with 100% CPU busy.',

    'step.irq.start':
      'Driver initializes buffer state and writes B0 (1/{total}) with interrupts enabled ({cost} µs). Controller marks STATUS = BUSY.',
    'step.irq.sleep':
      'Driver blocks; device transfers B{byte} ({deviceTime} µs) while the CPU runs other processes.',
    'step.irq.ack':
      'Device finishes B{byte} and raises IRQ (#{irqNum}). CPU preempts the running task, enters io_isr(), and clears the IRQ ({isrCost} µs).',
    'step.irq.next':
      'More bytes remain ({idx}/{total}): io_isr() writes B{byte} to data-out and restarts the controller ({copyCost} µs).',
    'step.irq.done':
      'Device finishes final byte B{byte} and raises IRQ (#{irqNum}). io_isr() clears it and wakes the driver ({isrCost} µs). Total: {totalTime} µs (CPU I/O: {cpuIoTime} µs).',

    'step.dma.setup':
      'CPU pins the {bytes}-byte buffer in RAM, loads DMA address/count/control registers, starts DMA ({dmaSetup} µs), and blocks.',
    'step.dma.transfer':
      'DMA moves B{byte} ({idx}/{total}) to the device ({deviceTime} µs; {remaining} left) while the CPU executes other processes.',
    'step.dma.done':
      'DMA byte count reaches 0 and raises one IRQ. dma_isr() clears it and wakes the driver, which unmaps and unpins the buffer ({isrCost} µs). Total: {totalTime} µs (CPU I/O: {cpuIoTime} µs).',
  },
  'zh-TW': {
    'method.group': '檢視方式',
    'method.polling': '輪詢',
    'method.interrupt': '中斷驅動',
    'method.dma': 'DMA',
    'preset.label': '範例',

    'in.bytes': '傳送大小（位元組）',
    'in.deviceTime': '裝置每位元組時間',
    'in.copyCost': '驅動寫入暫存器時間',
    'in.isrCost': '每次中斷 ISR 成本',
    'in.dmaSetup': 'DMA 設定成本',
    'in.unitBytes': 'B',
    'in.unitUs': 'µs',

    'diagram.label': '輪詢、中斷驅動 I/O 與 DMA 在 {maxTime} 微秒內的 CPU 與裝置並排時間線。',
    'lane.cpu': 'CPU',
    'lane.dev': '裝置',
    'lane.dma': 'DMA',
    'summary.band': 'CPU I/O {cpuIo}/{total} µs（{pct}%）· {irqs} 次中斷',
    'summary.bandPlural': 'CPU I/O {cpuIo}/{total} µs（{pct}%）· {irqs} 次中斷',

    'seg.issue': '寫入 B{b}',
    'seg.setup': 'DMA 設定',
    'seg.poll': '輪詢',
    'seg.isr': 'ISR',
    'seg.other': '其他工作',
    'seg.transfer': 'B{b}',
    'seg.irq': 'IRQ',

    'legend.issue': '驅動／DMA 設定',
    'legend.poll': '忙碌等待輪詢',
    'legend.isr': 'ISR 成本',
    'legend.other': 'CPU 執行其他工作',
    'legend.dev': '裝置／DMA 傳送',
    'legend.irq': '中斷（IRQ）',

    'ctrl.label': '控制器與訊號狀態',
    'ctrl.status': 'STATUS',
    'ctrl.data': 'DATA-OUT',
    'ctrl.irq': 'IRQ',
    'ctrl.bytes': '位元組進度',
    'ctrl.dmaCount': 'DMA 剩餘計數',
    'ctrl.status.idle': 'IDLE',
    'ctrl.status.busy': 'BUSY',
    'ctrl.status.done': 'DONE',
    'ctrl.irq.high': '已發出 → ISR 已清除',
    'ctrl.irq.low': 'LOW',

    'metric.elapsed': '經過時間',
    'metric.cpuIo': 'CPU 花於 I/O',
    'metric.cpuFree': 'CPU 空出時間',
    'metric.irqs': '中斷次數',

    'cmp.heading': '三種方式比較（單位：µs）',
    'cmp.col.method': '方式',
    'cmp.col.total': '總時間',
    'cmp.col.cpuIo': 'CPU I/O',
    'cmp.col.poll': '自旋',
    'cmp.col.free': '空出',
    'cmp.col.pct': 'I/O %',
    'cmp.col.irq': '中斷',
    'cmp.bestCpu': 'CPU I/O 時間最少：{method}',
    'cmp.fastest': '總耗時最短：{method}',

    'step.start': '準備傳送 {n} 個位元組（{method}）。',
    'step.poll.issue':
      'CPU 將 B{byte}（{idx}/{total}）寫入 data-out 並設定 CMD_READY（{cost} µs）。控制器將 STATUS 設為 BUSY。',
    'step.poll.wait':
      '裝置正在傳送 B{byte}（{deviceTime} µs）。同時 CPU 不斷讀取 STATUS 忙碌自旋，在下一個位元組前浪費 {deviceTime} µs。',
    'step.poll.drain':
      '裝置完成最後一個位元組 B{byte}（{deviceTime} µs），CPU 也結束輪詢 STATUS。總計 {totalTime} µs，CPU 全程 100% 忙於 I/O。',

    'step.irq.start':
      '驅動程式初始化緩衝區狀態，並啟用中斷後寫入 B0（1/{total}）（{cost} µs）。控制器將 STATUS 設為 BUSY。',
    'step.irq.sleep':
      '驅動程式睡眠等待；裝置傳送 B{byte}（{deviceTime} µs）期間，CPU 可執行其他行程。',
    'step.irq.ack':
      '裝置完成 B{byte} 並發出 IRQ（第 {irqNum} 次）。CPU 搶占目前工作，進入 io_isr() 並清除中斷（{isrCost} µs）。',
    'step.irq.next':
      '尚有剩餘位元組（{idx}/{total}）：io_isr() 將 B{byte} 寫入 data-out 並再次啟動控制器（{copyCost} µs）。',
    'step.irq.done':
      '裝置完成最後一個位元組 B{byte} 並發出 IRQ（第 {irqNum} 次）。io_isr() 清除中斷並喚醒驅動程式（{isrCost} µs）。總耗時 {totalTime} µs（CPU I/O：{cpuIoTime} µs）。',

    'step.dma.setup':
      'CPU 將 {bytes} 位元組的緩衝區釘選在 RAM 中，寫入 DMA 位址、計數與控制暫存器後啟動 DMA（{dmaSetup} µs），隨即進入睡眠。',
    'step.dma.transfer':
      'DMA 將 B{byte}（{idx}/{total}）直接搬往裝置（{deviceTime} µs；剩餘 {remaining}），期間 CPU 執行其他行程。',
    'step.dma.done':
      'DMA 位元組計數歸零並發出單一次 IRQ。dma_isr() 清除中斷並喚醒驅動程式，隨後解除映射與 page 釘選（{isrCost} µs）。總耗時 {totalTime} µs（CPU I/O：{cpuIoTime} µs）。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
