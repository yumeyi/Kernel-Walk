import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'mode.group': 'I/O pattern',
    'mode.blocking': 'Blocking',
    'mode.nonblocking': 'Non-blocking',
    'mode.async': 'Asynchronous',
    'mode.vectored': 'Vectored (writev)',
    'preset.label': 'Presets',

    'dev.badge': 'Scenario device',
    'dev.network': 'Network socket (stream / non-blocking)',
    'dev.char': 'Character device (serial / terminal)',
    'dev.block': 'Block / regular file (atomic writev, page cache)',

    'in.deviceWait': 'Device wait time',
    'in.copyTime': 'Kernel/user copy time',
    'in.syscallCost': 'Syscall trap overhead',
    'in.pollInterval': 'Work slice between polls',
    'in.appWork': 'Other app work',
    'in.buffers': 'Scatter-gather buffers (K)',
    'in.unitMs': 'ms',

    'diagram.models':
      'Comparison of blocking, non-blocking, and asynchronous I/O timelines over {maxTime} milliseconds.',
    'diagram.vectored':
      'Scatter-gather diagram of {buffers} user iovec buffers and timeline comparing {buffers} write() calls with 1 writev() call over {maxTime} milliseconds.',

    'lane.app': 'App',
    'lane.kernel': 'Kernel',
    'lane.sep': '{k}×write',
    'lane.vec': 'writev',

    'summary.model': '{total} ms · {calls} call · {eagain} EAGAIN',
    'summary.modelPlural': '{total} ms · {calls} calls · {eagain} EAGAIN',
    'summary.vecSep': '{total} ms · {calls} syscalls · non-atomic',
    'summary.vecOne': '{total} ms · 1 syscall · atomic on regular files',

    'seg.syscall': 'call',
    'seg.blocked': 'blocked (sleep)',
    'seg.copyWait': 'copy wait',
    'seg.work': 'app work',
    'seg.idle': 'wait / idle',
    'seg.device': 'device wait',
    'seg.kcopy': 'copy',
    'seg.buf': 'iov[{i}]',
    'seg.eagain': 'EAGAIN',
    'seg.done': 'I/O done',

    'vec.userTitle': 'User iovec[] buffers',
    'vec.kernelTitle': 'Kernel writev() gather',
    'vec.streamTitle': 'Contiguous output',
    'vec.streamSub': 'one request',

    'legend.syscall': 'Syscall trap',
    'legend.blocked': 'Thread blocked',
    'legend.copy': 'Kernel ↔ user copy',
    'legend.work': 'App work',
    'legend.idle': 'Idle / spin wait',
    'legend.device': 'Device wait',
    'legend.eagain': 'EAGAIN',
    'legend.done': 'I/O ready',

    'ctrl.label': 'Thread & syscall state',
    'ctrl.thread': 'Thread',
    'ctrl.thread.running': 'RUNNING',
    'ctrl.thread.blocked': 'BLOCKED',
    'ctrl.thread.done': 'DONE',
    'ctrl.ret': 'Last return',
    'ctrl.ret.none': '—',
    'ctrl.ret.eagain': '-1 (EAGAIN)',
    'ctrl.ret.queued': 'QUEUED (0)',
    'ctrl.ret.bytes': 'BYTES (len)',
    'ctrl.calls': 'Syscalls',
    'ctrl.work': 'App work',

    'vecCtrl.label': 'Vectored I/O state',
    'vecCtrl.active': 'Active iovec',
    'vecCtrl.gathered': 'Gathered',
    'vecCtrl.vecCalls': 'writev syscalls',
    'vecCtrl.sepCalls': 'K×write syscalls',
    'vecCtrl.atomic': 'Atomicity',
    'vecCtrl.atomicVal': 'regular files only',

    'metric.elapsed': 'Elapsed time',
    'metric.block': 'I/O block time',
    'metric.calls': 'Syscalls',
    'metric.overlap': 'Overlapped work',
    'metric.vecTime': 'writev() time',
    'metric.sepTime': 'K×write() time',
    'metric.callsSaved': 'Syscalls saved',
    'metric.timeSaved': 'Time saved',

    'cmp.heading': 'I/O models compared (ms)',
    'cmp.col.model': 'Model',
    'cmp.col.total': 'Total',
    'cmp.col.ioDone': 'I/O done',
    'cmp.col.block': 'Block',
    'cmp.col.calls': 'Calls',
    'cmp.col.eagain': 'EAGAIN',
    'cmp.col.overlap': 'Overlap',
    'cmp.fastest': 'Fastest completion: {model}',
    'cmp.tie': 'Tie for fastest completion ({time} ms): {models}',
    'cmp.tieSep': ', ',

    'vcmp.heading': 'Vectored vs separate writes (ms)',
    'vcmp.col.approach': 'Approach',
    'vcmp.col.total': 'Total',
    'vcmp.col.calls': 'Syscalls',
    'vcmp.col.atomic': 'Atomic',
    'vcmp.yes': 'Yes',
    'vcmp.yesFile': 'Regular files',
    'vcmp.no': 'No',

    'step.start': 'Ready to examine {mode}.',
    'step.blk.call':
      'Application invokes blocking read() ({syscallCost} ms trap). Kernel checks whether device data is ready.',
    'step.blk.sleep':
      'Data is not ready: kernel puts the thread to sleep on the wait queue for {deviceWait} ms while the device completes.',
    'step.blk.copy':
      'Data arrives; kernel synchronously copies from kernel buffer to user buffer ({copyTime} ms) and read() returns.',
    'step.blk.copyDone':
      'Data arrives; kernel synchronously copies from kernel buffer to user buffer ({copyTime} ms) and read() returns. No other work is left. Total: {totalTime} ms.',
    'step.blk.copyBuffered':
      'Data is already buffered; kernel synchronously copies from kernel buffer to user buffer ({copyTime} ms) and read() returns.',
    'step.blk.copyBufferedDone':
      'Data is already buffered; kernel synchronously copies from kernel buffer to user buffer ({copyTime} ms) and read() returns. No other work is left. Total: {totalTime} ms.',
    'step.blk.work':
      'Only after read() returns can the application run its {appWork} ms of other work. Total: {totalTime} ms.',

    'step.nb.eagain':
      'Non-blocking read() #{callNum} traps ({syscallCost} ms), sees no data yet, and returns -1 (errno = EAGAIN) immediately.',
    'step.nb.work':
      'Application runs {workSlice} ms of other work during the {pollInterval} ms interval before trying again ({workDone}/{appWork} ms done).',
    'step.nb.workIdle':
      'Application runs {workSlice} ms of other work, then waits the remaining {idle} ms of the {pollInterval} ms interval before trying again ({workDone}/{appWork} ms done).',
    'step.nb.idle':
      'No other app work remains; the thread burns {pollInterval} ms waiting before the next non-blocking poll.',
    'step.nb.ready':
      'Non-blocking read() #{callNum} finds data ready ({syscallCost} ms trap), copies synchronously for {copyTime} ms, and returns bytes.',
    'step.nb.readyDone':
      'Non-blocking read() #{callNum} finds data ready ({syscallCost} ms trap), copies synchronously for {copyTime} ms, and returns bytes. No other work is left. Total: {totalTime} ms ({eagain} EAGAINs).',
    'step.nb.readyDoneOne':
      'Non-blocking read() #{callNum} finds data ready ({syscallCost} ms trap), copies synchronously for {copyTime} ms, and returns bytes. No other work is left. Total: {totalTime} ms ({eagain} EAGAIN).',
    'step.nb.finish':
      'Application finishes the remaining {remWork} ms of work. Total: {totalTime} ms ({eagain} EAGAINs).',
    'step.nb.regular':
      'O_NONBLOCK has no effect on a regular file: read() #1 traps ({syscallCost} ms), misses the page cache, and the thread sleeps {deviceWait} ms exactly as in blocking mode. No EAGAIN.',
    'step.nb.regularCopy':
      'The disk read completes; the kernel copies the data ({copyTime} ms) and read() returns bytes.',
    'step.nb.regularCopyDone':
      'The disk read completes; the kernel copies the data ({copyTime} ms) and read() returns bytes. No other work is left. Total: {totalTime} ms, the same as blocking I/O.',
    'step.nb.regularFinish':
      'Application runs its {appWork} ms of other work only now. Total: {totalTime} ms, the same as blocking I/O.',
    'step.nb.finishOne':
      'Application finishes the remaining {remWork} ms of work. Total: {totalTime} ms ({eagain} EAGAIN).',

    'step.aio.submit':
      'aio_read() submits the request to the kernel ({syscallCost} ms) and returns immediately without waiting.',
    'step.aio.work':
      'Application completes its {appWork} ms of work while the kernel handles the I/O; now waits for I/O completion.',
    'step.aio.bgDone':
      'Kernel/DMA asynchronously finishes the device wait and copies into the user buffer while the app is still working.',
    'step.aio.bgCopied':
      'Kernel/DMA copies the already-buffered data into the user buffer while the app is still working.',
    'step.aio.bgDoneTogether':
      'Kernel/DMA finishes the device wait and the copy into the user buffer just as the app finishes its own work: nothing was waited for. Total: {totalTime} ms (0 ms blocked).',
    'step.aio.bgDoneTogetherBuffered':
      'Kernel/DMA copies the already-buffered data into the user buffer just as the app finishes its own work: nothing was waited for. Total: {totalTime} ms (0 ms blocked).',
    'step.aio.reap':
      'Async I/O is complete in the user buffer; aio_suspend() returns at once and aio_return() collects the result. Total: {totalTime} ms (0 ms blocked).',
    'step.aio.suspend':
      'With nothing else to do, the app calls aio_suspend(): the thread sleeps until the I/O completes ({wait} ms blocked).',
    'step.aio.reapWait':
      'The I/O completes after {wait} ms; aio_suspend() returns and aio_return() collects the result. Total: {totalTime} ms ({wait} ms blocked).',

    'step.vec.call':
      'Application passes an iovec[{buffers}] array into a single writev() call ({syscallCost} ms syscall entry).',
    'step.vec.gather':
      'Kernel gathers iov[{idx}] ({done}/{buffers}) from user memory into the kernel buffer ({copyTime} ms) without another syscall.',
    'step.vec.done':
      'Kernel finishes gathering the last buffer iov[{idx}] ({done}/{buffers}) and returns total bytes. Total: {vectoredTime} ms vs {separateTime} ms for {buffers}×write().',
  },
  'zh-TW': {
    'mode.group': 'I/O 模式',
    'mode.blocking': '阻塞式',
    'mode.nonblocking': '非阻塞式',
    'mode.async': '非同步',
    'mode.vectored': '向量式（writev）',
    'preset.label': '範例',

    'dev.badge': '情境裝置',
    'dev.network': '網路 socket（串流／非阻塞）',
    'dev.char': '字元裝置（序列埠／終端機）',
    'dev.block': '區塊／一般檔案（原子 writev、page cache）',

    'in.deviceWait': '裝置等待時間',
    'in.copyTime': '核心／使用者複製時間',
    'in.syscallCost': '系統呼叫切換成本',
    'in.pollInterval': '輪詢間隔工作時間',
    'in.appWork': '應用程式其他工作',
    'in.buffers': '分散—聚集緩衝區數（K）',
    'in.unitMs': 'ms',

    'diagram.models': '阻塞式、非阻塞式與非同步 I/O 在 {maxTime} 毫秒內的時間線比較。',
    'diagram.vectored':
      '{buffers} 個使用者 iovec 緩衝區的分散—聚集示意圖，以及比較 {buffers} 次 write() 與 1 次 writev() 在 {maxTime} 毫秒內的時間線。',

    'lane.app': '應用',
    'lane.kernel': '核心',
    'lane.sep': '{k}×write',
    'lane.vec': 'writev',

    'summary.model': '{total} ms · {calls} 次呼叫 · {eagain} 次 EAGAIN',
    'summary.modelPlural': '{total} ms · {calls} 次呼叫 · {eagain} 次 EAGAIN',
    'summary.vecSep': '{total} ms · {calls} 次系統呼叫 · 非原子',
    'summary.vecOne': '{total} ms · 1 次系統呼叫 · 一般檔案上為原子',

    'seg.syscall': '呼叫',
    'seg.blocked': '阻塞睡眠',
    'seg.copyWait': '等待複製',
    'seg.work': '應用工作',
    'seg.idle': '等待／自旋',
    'seg.device': '裝置等待',
    'seg.kcopy': '複製',
    'seg.buf': 'iov[{i}]',
    'seg.eagain': 'EAGAIN',
    'seg.done': 'I/O 完成',

    'vec.userTitle': '使用者 iovec[] 緩衝區',
    'vec.kernelTitle': '核心 writev() 聚集',
    'vec.streamTitle': '連續輸出串流',
    'vec.streamSub': '單一請求',

    'legend.syscall': '系統呼叫進入',
    'legend.blocked': '執行緒阻塞',
    'legend.copy': '核心 ↔ 使用者複製',
    'legend.work': '應用程式工作',
    'legend.idle': '自旋／等待事件',
    'legend.device': '裝置等待',
    'legend.eagain': 'EAGAIN',
    'legend.done': 'I/O 就緒',

    'ctrl.label': '執行緒與系統呼叫狀態',
    'ctrl.thread': '執行緒',
    'ctrl.thread.running': '執行中',
    'ctrl.thread.blocked': '阻塞',
    'ctrl.thread.done': '完成',
    'ctrl.ret': '上次回傳',
    'ctrl.ret.none': '—',
    'ctrl.ret.eagain': '-1 (EAGAIN)',
    'ctrl.ret.queued': 'QUEUED (0)',
    'ctrl.ret.bytes': 'BYTES (len)',
    'ctrl.calls': '系統呼叫',
    'ctrl.work': '應用工作',

    'vecCtrl.label': '向量式 I/O 狀態',
    'vecCtrl.active': '目前 iovec',
    'vecCtrl.gathered': '已聚集緩衝區',
    'vecCtrl.vecCalls': 'writev 呼叫',
    'vecCtrl.sepCalls': 'K×write 呼叫',
    'vecCtrl.atomic': '原子性',
    'vecCtrl.atomicVal': '僅一般檔案保證',

    'metric.elapsed': '總耗時',
    'metric.block': 'I/O 阻塞時間',
    'metric.calls': '系統呼叫數',
    'metric.overlap': '重疊工作時間',
    'metric.vecTime': 'writev() 耗時',
    'metric.sepTime': 'K×write() 耗時',
    'metric.callsSaved': '省下系統呼叫',
    'metric.timeSaved': '省下時間',

    'cmp.heading': '三種 I/O 模型比較（單位：ms）',
    'cmp.col.model': '模型',
    'cmp.col.total': '總耗時',
    'cmp.col.ioDone': 'I/O 完成',
    'cmp.col.block': '阻塞',
    'cmp.col.calls': '呼叫',
    'cmp.col.eagain': 'EAGAIN',
    'cmp.col.overlap': '重疊',
    'cmp.fastest': '總耗時最短：{model}',
    'cmp.tie': '總耗時最短並列（{time} ms）：{models}',
    'cmp.tieSep': '、',

    'vcmp.heading': '向量式與多次獨立寫入比較（單位：ms）',
    'vcmp.col.approach': '寫法',
    'vcmp.col.total': '總耗時',
    'vcmp.col.calls': '系統呼叫',
    'vcmp.col.atomic': '原子性',
    'vcmp.yes': '是',
    'vcmp.yesFile': '一般檔案才是',
    'vcmp.no': '否',

    'step.start': '準備觀察「{mode}」。',
    'step.blk.call':
      '應用程式呼叫阻塞式 read()（切換成本 {syscallCost} ms）。核心檢查裝置資料是否已就緒。',
    'step.blk.sleep':
      '資料尚未就緒：核心將執行緒置入等待佇列睡眠 {deviceWait} ms，直到裝置傳輸完成。',
    'step.blk.copy':
      '資料抵達；核心同步將資料從核心緩衝區複製到使用者緩衝區（{copyTime} ms），read() 隨即返回。',
    'step.blk.copyDone':
      '資料抵達；核心同步將資料從核心緩衝區複製到使用者緩衝區（{copyTime} ms），read() 隨即返回。沒有其他工作。總耗時 {totalTime} ms。',
    'step.blk.copyBuffered':
      '資料已在緩衝區中；核心同步將資料從核心緩衝區複製到使用者緩衝區（{copyTime} ms），read() 隨即返回。',
    'step.blk.copyBufferedDone':
      '資料已在緩衝區中；核心同步將資料從核心緩衝區複製到使用者緩衝區（{copyTime} ms），read() 隨即返回。沒有其他工作。總耗時 {totalTime} ms。',
    'step.blk.work':
      '只有在 read() 返回之後，應用程式才能執行剩餘的 {appWork} ms 工作。總耗時 {totalTime} ms。',

    'step.nb.eagain':
      '第 {callNum} 次非阻塞 read() 進入核心（{syscallCost} ms），發現資料尚未就緒，立即回傳 -1（errno = EAGAIN）。',
    'step.nb.work':
      '應用程式在 {pollInterval} ms 間隔內先執行 {workSlice} ms 其他工作，再重新檢查（已完成 {workDone}/{appWork} ms）。',
    'step.nb.workIdle':
      '應用程式在 {pollInterval} ms 間隔內先執行 {workSlice} ms 其他工作，再空等剩下的 {idle} ms，然後重新檢查（已完成 {workDone}/{appWork} ms）。',
    'step.nb.idle': '沒有其他工作可做；執行緒在下次非阻塞輪詢前空等 {pollInterval} ms。',
    'step.nb.ready':
      '第 {callNum} 次非阻塞 read() 發現資料已就緒（{syscallCost} ms），同步複製 {copyTime} ms 後回傳位元組數。',
    'step.nb.readyDone':
      '第 {callNum} 次非阻塞 read() 發現資料已就緒（{syscallCost} ms），同步複製 {copyTime} ms 後回傳位元組數。沒有其他工作。總耗時 {totalTime} ms（共 {eagain} 次 EAGAIN）。',
    'step.nb.readyDoneOne':
      '第 {callNum} 次非阻塞 read() 發現資料已就緒（{syscallCost} ms），同步複製 {copyTime} ms 後回傳位元組數。沒有其他工作。總耗時 {totalTime} ms（共 {eagain} 次 EAGAIN）。',
    'step.nb.finish':
      '應用程式完成剩餘 {remWork} ms 工作。總耗時 {totalTime} ms（共 {eagain} 次 EAGAIN）。',
    'step.nb.regular':
      'O_NONBLOCK 對一般檔案沒有作用：第 1 次 read() 陷入核心（{syscallCost} ms），page cache 未命中，執行緒和阻塞模式一樣睡眠 {deviceWait} ms，不會回傳 EAGAIN。',
    'step.nb.regularCopy': '磁碟讀取完成，核心複製資料（{copyTime} ms），read() 回傳位元組數。',
    'step.nb.regularCopyDone':
      '磁碟讀取完成，核心複製資料（{copyTime} ms），read() 回傳位元組數。沒有其他工作。總耗時 {totalTime} ms，與阻塞式 I/O 相同。',
    'step.nb.regularFinish':
      '應用程式到這時才執行 {appWork} ms 的其他工作。總耗時 {totalTime} ms，與阻塞式 I/O 相同。',
    'step.nb.finishOne':
      '應用程式完成剩餘 {remWork} ms 工作。總耗時 {totalTime} ms（共 {eagain} 次 EAGAIN）。',

    'step.aio.submit':
      'aio_read() 將請求送入核心佇列（{syscallCost} ms），不等待裝置即刻返回使用者空間。',
    'step.aio.work':
      '應用程式在核心處理 I/O 期間完成全部 {appWork} ms 工作，接著等待非同步 I/O 完成通知。',
    'step.aio.bgDone':
      '在應用程式仍執行其他工作時，核心與 DMA 已於背景完成裝置等待與使用者緩衝區複製。',
    'step.aio.bgCopied':
      '在應用程式仍執行其他工作時，核心與 DMA 已在背景把緩衝區裡現成的資料複製到使用者緩衝區。',
    'step.aio.bgDoneTogether':
      '核心與 DMA 完成裝置等待與使用者緩衝區複製的同時，應用程式也剛好做完自己的工作：沒有任何等待。總耗時 {totalTime} ms（阻塞 0 ms）。',
    'step.aio.bgDoneTogetherBuffered':
      '核心與 DMA 把緩衝區裡現成的資料複製到使用者緩衝區的同時，應用程式也剛好做完自己的工作：沒有任何等待。總耗時 {totalTime} ms（阻塞 0 ms）。',
    'step.aio.reap':
      '非同步 I/O 已把資料送達使用者緩衝區，aio_suspend() 立即返回，再由 aio_return() 取得結果。總耗時 {totalTime} ms（阻塞 0 ms）。',
    'step.aio.suspend':
      '應用程式沒有別的事可做，呼叫 aio_suspend()：執行緒睡眠，直到 I/O 完成（阻塞 {wait} ms）。',
    'step.aio.reapWait':
      '{wait} ms 後 I/O 完成，aio_suspend() 返回，再由 aio_return() 取得結果。總耗時 {totalTime} ms（阻塞 {wait} ms）。',

    'step.vec.call':
      '應用程式將包含 {buffers} 段位址的 iovec[] 陣列傳入單一 writev() 系統呼叫（切換 {syscallCost} ms）。',
    'step.vec.gather':
      '核心依序從使用者記憶體聚集 iov[{idx}]（{done}/{buffers}）至核心緩衝區（{copyTime} ms），無需再次系統呼叫。',
    'step.vec.done':
      '核心完成最後一段緩衝區 iov[{idx}]（{done}/{buffers}）的聚集並回傳總位元組數。總計 {vectoredTime} ms（相較 {buffers}×write() 的 {separateTime} ms）。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
