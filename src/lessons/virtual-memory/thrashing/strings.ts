import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'ws.empty': 'No reference strings: type some in the Inputs tab.',
    'ws.start':
      'Working-set window Δ = {delta} (in references), memory size m = {frames} (in frames). Step through time.',
    'ws.ok':
      'Time {t}: the working sets add up to D = {demand} ≤ m = {frames}. Every process can keep its working set in memory.',
    'ws.overload':
      'Time {t}: D = {demand} > m = {frames}. The working sets no longer fit, so the processes would steal frames from one another and thrash. The OS should suspend a process.',
    'pff.empty': 'No references: type some in the Inputs tab.',
    'pff.start':
      'The process starts with {n} frames. Fault-rate bounds: below {lower}% give a frame back, above {upper}% add one.',
    'pff.start.one':
      'The process starts with 1 frame. Fault-rate bounds: below {lower}% give a frame back, above {upper}% add one.',
    'pff.hit': 'Page {page}: hit. Frames: {frames}.',
    'pff.fault': 'Page {page}: page fault, loaded into a free frame. Frames: {frames}.',
    'pff.faultEvict':
      'Page {page}: page fault, the least recently used page {evicted} is replaced. Frames: {frames}.',
    'pff.growHit':
      'Page {page}: hit. The fault rate over the last window is {rate}% > {upper}%: the process gets one more frame ({frames} now).',
    'pff.growFault':
      'Page {page}: page fault. The fault rate over the last window is {rate}% > {upper}%, so the process first gets one more frame ({frames} now) and page {page} is loaded into it: no page is replaced.',
    'pff.growFaultSpare':
      'Page {page}: page fault. The fault rate over the last window is {rate}% > {upper}%, so the process gets one more frame ({frames} now). It still had free frames, so page {page} goes into one of them: these are start-up faults, not a shortage.',
    'pff.shrinkHit':
      'Page {page}: hit. The fault rate over the last window is {rate}% < {lower}% and page {released} was not used in it: page {released} leaves memory and its frame is taken back ({frames} now).',
    'pff.shrinkHitFree':
      'Page {page}: hit. The fault rate over the last window is {rate}% < {lower}% and a frame is free: it is taken back ({frames} now).',
    'pff.shrinkFault':
      'Page {page}: page fault, loaded into a free frame. The fault rate over the last window is {rate}% < {lower}% and page {released} was not used in it: page {released} leaves memory and its frame is taken back ({frames} now).',
    'pff.shrinkFaultFree':
      'Page {page}: page fault, loaded into a free frame. The fault rate over the last window is {rate}% < {lower}% and another frame is still free: it is taken back ({frames} now).',
    'pff.shrinkFaultEvict':
      'Page {page}: page fault, the least recently used page {evicted} is replaced. The fault rate over the last window is {rate}% < {lower}% and page {released} was not used in it: page {released} leaves memory and its frame is taken back ({frames} now).',
    'mode.label': 'View',
    'mode.curve': 'CPU utilization curve',
    'mode.workingset': 'Working sets',
    'mode.pff': 'Fault-frequency control',
    'curve.title': 'CPU utilization versus degree of multiprogramming',
    'curve.x': 'processes in memory (n)',
    'curve.y': 'CPU utilization',
    'curve.peak': 'peak: n = {n}',
    'curve.memory': 'Physical memory for user processes',
    'curve.wss': 'Working-set size per process',
    'curve.blocked': 'Time a process waits for I/O when memory suffices',
    'curve.frames': 'frames',
    'curve.pct': '%',
    'curve.model':
      'An illustrative model, not a measurement: utilization = 1 − b^n while the working sets fit; once they do not, the blocked fraction b rises toward 1.',
    'curve.peakInfo':
      'Utilization peaks at n = {n} ({u}%). Beyond n = {fit} (where n × working set exceeds memory) it no longer rises and eventually falls.',
    'curve.peakInfoNone':
      'Even one process’s working set is larger than memory, so every n is short of frames. Utilization is highest at n = {n} ({u}%) and only falls as processes are added.',
    'curve.peakInfoPast':
      'Utilization peaks at n = {n} ({u}%), just past n = {fit}, the last count whose working sets all fit: in this model a small shortage still costs less than an extra process gains. Beyond the peak it falls.',
    'curve.peakInfoAllFit':
      'Up to n = {fit} the working sets all fit, which is beyond this chart (n ≤ {max}): utilization reaches {u}% at n = {n} and does not fall here.',
    'curve.trap':
      'A scheduler that adds a process whenever the CPU looks idle keeps moving to the right of the peak: it makes thrashing worse.',
    'm.peakN': 'Best degree',
    'm.peakU': 'Peak utilization',
    'm.fit': 'Processes that fit',
    'ws.chart': 'Working-set sizes over time',
    'ws.chartX': 'time (references)',
    'ws.chartY': 'frames',
    'ws.demand': 'Total demand D',
    'ws.memory': 'Memory m = {frames}',
    'ws.proc': 'Process {n}',
    'ws.window': 'window',
    'ws.set': 'working set',
    'ws.wss': 'WSS = {n}',
    'ws.finished': 'finished',
    'ws.status.ok': 'D ≤ m: fits',
    'ws.status.over': 'D > m: thrashing risk',
    'pff.chart': 'Frames allocated over time',
    'pff.chartX': 'time (references)',
    'pff.chartY': 'frames',
    'pff.alloc': 'Frames allocated',
    'pff.resident': 'Resident pages (least recently used first)',
    'pff.rate': 'Fault rate in the last {w} references',
    'pff.warm': 'warming up',
    'pff.faults': 'Page faults',
    'pff.mean': 'Average frames',
    'pff.refs': 'References',
    'pff.fault.mark': 'fault',
    'in.delta': 'Window Δ (references, 1–20)',
    'in.frames': 'Memory m (frames)',
    'in.proc': 'Reference string of process {n} (page numbers)',
    'in.refs': 'Reference string (page numbers)',
    'in.lower': 'Lower bound (% faults)',
    'in.upper': 'Upper bound (% faults)',
    'in.initial': 'Initial frames (1–10)',
    'in.apply': 'Apply',
    'panel.model': 'Model',
  },
  'zh-TW': {
    'ws.empty': '沒有參照字串：請到「輸入」頁籤輸入。',
    'ws.start': '工作集視窗 Δ = {delta} 次參照，記憶體 m = {frames} 個 frame。請逐步走過時間。',
    'ws.ok':
      '時間 {t}：各工作集加起來 D = {demand} ≤ m = {frames}。每個行程都能把工作集留在記憶體中。',
    'ws.overload':
      '時間 {t}：D = {demand} > m = {frames}。工作集已放不下，行程會互相搶 frame 而發生 thrashing。作業系統應該暫停一個行程。',
    'pff.empty': '沒有參照：請到「輸入」頁籤輸入。',
    'pff.start':
      '行程一開始有 {n} 個 frame。錯誤率上下界：低於 {lower}% 就歸還一個 frame，高於 {upper}% 就多給一個。',
    'pff.hit': 'page {page}：命中。frame 數：{frames}。',
    'pff.fault': 'page {page}：page fault，載入 free frame。frame 數：{frames}。',
    'pff.faultEvict':
      'page {page}：page fault，置換最久沒用的 page {evicted}。frame 數：{frames}。',
    'pff.growHit':
      'page {page}：命中。最近一個視窗的錯誤率是 {rate}% > {upper}%：行程多得到一個 frame（現在 {frames} 個）。',
    'pff.growFault':
      'page {page}：page fault。最近一個視窗的錯誤率是 {rate}% > {upper}%，所以行程先多得到一個 frame（現在 {frames} 個），page {page} 就載入這個 frame：不必置換任何 page。',
    'pff.growFaultSpare':
      'page {page}：page fault。最近一個視窗的錯誤率是 {rate}% > {upper}%，所以行程多得到一個 frame（現在 {frames} 個）。它本來就還有空的 frame，page {page} 載入其中一個：這些是啟動時的 page fault，不是 frame 不夠。',
    'pff.shrinkHit':
      'page {page}：命中。最近一個視窗的錯誤率是 {rate}% < {lower}%，而且 page {released} 在視窗內沒有被用到：page {released} 離開記憶體，它的 frame 被收回（現在 {frames} 個）。',
    'pff.shrinkHitFree':
      'page {page}：命中。最近一個視窗的錯誤率是 {rate}% < {lower}%，而且有一個 free frame：收回這個 frame（現在 {frames} 個）。',
    'pff.shrinkFault':
      'page {page}：page fault，載入 free frame。最近一個視窗的錯誤率是 {rate}% < {lower}%，而且 page {released} 在視窗內沒有被用到：page {released} 離開記憶體，它的 frame 被收回（現在 {frames} 個）。',
    'pff.shrinkFaultFree':
      'page {page}：page fault，載入 free frame。最近一個視窗的錯誤率是 {rate}% < {lower}%，而且還有另一個 free frame：收回這個 frame（現在 {frames} 個）。',
    'pff.shrinkFaultEvict':
      'page {page}：page fault，置換最久沒用的 page {evicted}。最近一個視窗的錯誤率是 {rate}% < {lower}%，而且 page {released} 在視窗內沒有被用到：page {released} 離開記憶體，它的 frame 被收回（現在 {frames} 個）。',
    'mode.label': '檢視',
    'mode.curve': 'CPU 使用率曲線',
    'mode.workingset': '工作集',
    'mode.pff': '錯誤頻率控制',
    'curve.title': 'CPU 使用率與 degree of multiprogramming',
    'curve.x': '記憶體中的行程數（n）',
    'curve.y': 'CPU 使用率',
    'curve.peak': '峰值：n = {n}',
    'curve.memory': '可供使用者行程使用的實體記憶體',
    'curve.wss': '每個行程的工作集大小',
    'curve.blocked': '記憶體足夠時，行程等待 I/O 的時間比例',
    'curve.frames': '個 frame',
    'curve.pct': '%',
    'curve.model':
      '這是說明用的模型，不是實測：工作集放得下時使用率 = 1 − b^n；放不下之後，等待比例 b 會趨近 1。',
    'curve.peakInfo':
      '使用率在 n = {n} 時達到峰值（{u}%）。超過 n = {fit}（n × 工作集大於記憶體）之後，使用率不再上升，最終會下降。',
    'curve.peakInfoNone':
      '連一個行程的工作集都比記憶體大，所以每個 n 都缺 frame。使用率在 n = {n} 時最高（{u}%），每多一個行程都只會下降。',
    'curve.peakInfoPast':
      '使用率在 n = {n} 時達到峰值（{u}%），比 n = {fit}（工作集全部放得下的最大行程數）多一點：在這個模型中，稍微不夠的記憶體所造成的損失，仍小於多一個行程帶來的好處。過了峰值之後使用率就會下降。',
    'curve.peakInfoAllFit':
      '直到 n = {fit} 工作集都放得下，已超出這張圖的範圍（n ≤ {max}）：使用率在 n = {n} 時達到 {u}%，在圖中不會下降。',
    'curve.trap':
      '只要 CPU 看起來閒著就多放一個行程的排程器，會不斷往峰值右邊移動：它讓 thrashing 更嚴重。',
    'm.peakN': '最佳程度',
    'm.peakU': '峰值使用率',
    'm.fit': '放得下的行程數',
    'ws.chart': '工作集大小隨時間的變化',
    'ws.chartX': '時間（參照次數）',
    'ws.chartY': 'frame',
    'ws.demand': '總需求 D',
    'ws.memory': '記憶體 m = {frames}',
    'ws.proc': '行程 {n}',
    'ws.window': '視窗',
    'ws.set': '工作集',
    'ws.wss': 'WSS = {n}',
    'ws.finished': '已結束',
    'ws.status.ok': 'D ≤ m：放得下',
    'ws.status.over': 'D > m：有 thrashing 風險',
    'pff.chart': '配置的 frame 數隨時間的變化',
    'pff.chartX': '時間（參照次數）',
    'pff.chartY': 'frame',
    'pff.alloc': '配置的 frame 數',
    'pff.resident': '常駐 page（最久沒用的在前）',
    'pff.rate': '最近 {w} 次參照的錯誤率',
    'pff.warm': '暖機中',
    'pff.faults': 'Page fault',
    'pff.mean': '平均 frame 數',
    'pff.refs': '參照次數',
    'pff.fault.mark': '錯誤',
    'in.delta': '視窗 Δ（參照次數，1–20）',
    'in.frames': '記憶體 m（frame）',
    'in.proc': '行程 {n} 的參照字串（page number）',
    'in.refs': '參照字串（page number）',
    'in.lower': '下界（錯誤百分比）',
    'in.upper': '上界（錯誤百分比）',
    'in.initial': '初始 frame 數（1–10）',
    'in.apply': '套用',
    'panel.model': '模型',
  },
});

export type StringKey = keyof (typeof strings)['en'];
