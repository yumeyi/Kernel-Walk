import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'presets.label': 'Presets',
    'mode.label': 'Real-time algorithm',
    'mode.rm': 'Rate-Monotonic (RM)',
    'mode.edf': 'Earliest-Deadline-First (EDF)',
    'banner.rmPass': 'Utilization U = {u} ≤ RM Liu–Layland bound {b}: guaranteed schedulable.',
    'banner.rmGray':
      'Utilization U = {u} > RM bound {b} (≤ 1.0): sufficient test is inconclusive — simulate to verify!',
    'banner.edfOk': 'Utilization U = {u} ≤ 1.00: schedulable under preemptive EDF.',
    'banner.overloaded':
      'Utilization U = {u} > 1.00: CPU is overloaded — deadlines will be missed.',
    'banner.capped': '(Hyperperiod exceeds {max} ticks; simulated first {max} ticks.)',
    'stage.timeline': 'Periodic schedule & deadline timeline (click to seek)',
    'stage.cpu': 'CPU',
    'stage.idle': 'Idle',
    'stage.cs': 'CS',
    'stage.miss': 'MISS',
    'stage.taskMeta': 'p={p}, c={c}',
    'stage.latencyBar': 'Event latency: interrupt {intr} µs + dispatch {disp} µs = {total} µs',
    'step.run': 't = {t}: running {task}.',
    'step.release': 't = {t}: released {released}; running {task}.',
    'step.preempt': 't = {t}: {new} preempted {old}.',
    'step.miss': 't = {t}: DEADLINE MISS on {missed}!',
    'step.missRelease':
      't = {t}: DEADLINE MISS on {missed}! The late job is dropped; released {released}; running {task}.',
    'step.idle': 't = {t}: no ready periodic job (CPU idle).',
    'step.doneOk': 'Completed {horizon}-tick horizon with 0 deadline misses.',
    'step.doneMiss': 'Completed {horizon}-tick horizon with {n} deadline misses.',
    'step.doneMiss.one': 'Completed {horizon}-tick horizon with 1 deadline miss.',
    'step.doneOkCapped':
      'Stopped after the first {horizon} ticks (the hyperperiod is longer) with no deadline misses so far; later jobs can still miss.',
    'step.doneOkCappedSafe':
      'Stopped after the first {horizon} ticks (the hyperperiod is longer) with no deadline misses; the utilization test above guarantees that later jobs meet theirs too.',
    'step.doneMissCapped':
      'Stopped after the first {horizon} ticks (the hyperperiod is longer) with {n} deadline misses so far.',
    'step.doneMissCapped.one':
      'Stopped after the first {horizon} ticks (the hyperperiod is longer) with 1 deadline miss so far.',
    'step.doneMissNow':
      't = {horizon}: DEADLINE MISS on {missed}! Completed {horizon}-tick horizon with {n} deadline misses.',
    'step.doneMissNow.one':
      't = {horizon}: DEADLINE MISS on {missed}! Completed {horizon}-tick horizon with 1 deadline miss.',
    'step.doneMissCappedNow':
      't = {horizon}: DEADLINE MISS on {missed}! Stopped after the first {horizon} ticks (the hyperperiod is longer) with {n} deadline misses so far.',
    'step.doneMissCappedNow.one':
      't = {horizon}: DEADLINE MISS on {missed}! Stopped after the first {horizon} ticks (the hyperperiod is longer) with 1 deadline miss so far.',
    'in.tasks': 'Periodic tasks (period ≥ exec)',
    'in.limit': '{min}–{max} tasks, period 2–24',
    'in.period': 'Period (p)',
    'in.exec': 'Exec (c)',
    'in.add': '+ Add task',
    'in.remove': 'Remove',
    'in.removeOf': 'Remove {id}',
    'in.intrLat': 'Interrupt latency',
    'in.dispLat': 'Dispatch latency',
    'm.util': 'Utilization U',
    'm.bound': 'RM / EDF bound',
    'm.misses': 'Deadline misses',
    'm.preemptions': 'Preemptions',
    'm.latency': 'Event latency',
  },
  'zh-TW': {
    'presets.label': '預設範例',
    'mode.label': '即時排程演算法',
    'mode.rm': '速率單調（RM）',
    'mode.edf': '最早截止時間優先（EDF）',
    'banner.rmPass': '使用率 U = {u} ≤ Liu–Layland 上限 {b}：保證可排程。',
    'banner.rmGray':
      '使用率 U = {u} > Liu–Layland 上限 {b}（≤ 1.0）：充分條件無法判定——需透過模擬檢驗！',
    'banner.edfOk': '使用率 U = {u} ≤ 1.00：可搶占式 EDF 保證可排程。',
    'banner.overloaded': '使用率 U = {u} > 1.00：CPU 過載，必然錯過截止時間。',
    'banner.capped': '（超週期超過 {max} 個 tick，此處模擬前 {max} 個 tick。）',
    'stage.timeline': '週期性任務時間軸與截止時間標記（點擊可跳轉）',
    'stage.cpu': 'CPU',
    'stage.idle': '閒置',
    'stage.cs': '切換',
    'stage.miss': '錯過',
    'stage.taskMeta': 'p={p}, c={c}',
    'stage.latencyBar': '事件延遲：中斷 {intr} µs + 派送 {disp} µs = {total} µs',
    'step.run': 't = {t}：正在執行 {task}。',
    'step.release': 't = {t}：釋出週期工作 {released}；執行 {task}。',
    'step.preempt': 't = {t}：{new} 搶占了 {old}。',
    'step.miss': 't = {t}：{missed} 錯過截止時間！',
    'step.missRelease':
      't = {t}：{missed} 錯過截止時間！逾時的工作被捨棄；釋出週期工作 {released}；執行 {task}。',
    'step.idle': 't = {t}：沒有待執行的即時工作（CPU 閒置）。',
    'step.doneOk': '完成 {horizon} 個 tick 的超週期模擬，零次錯過截止時間。',
    'step.doneMiss': '完成 {horizon} 個 tick 的超週期模擬，共錯過 {n} 次截止時間。',
    'step.doneOkCapped':
      '模擬到前 {horizon} 個 tick 就停止（超週期更長），到目前為止沒有錯過截止時間；之後的工作仍可能錯過截止時間。',
    'step.doneOkCappedSafe':
      '模擬到前 {horizon} 個 tick 就停止（超週期更長），沒有錯過截止時間；上方的使用率檢驗保證之後的工作也不會錯過截止時間。',
    'step.doneMissCapped':
      '模擬到前 {horizon} 個 tick 就停止（超週期更長），到目前為止共錯過 {n} 次截止時間。',
    'step.doneMissNow':
      't = {horizon}：{missed} 錯過截止時間！完成 {horizon} 個 tick 的超週期模擬，共錯過 {n} 次截止時間。',
    'step.doneMissCappedNow':
      't = {horizon}：{missed} 錯過截止時間！模擬到前 {horizon} 個 tick 就停止（超週期更長），到目前為止共錯過 {n} 次截止時間。',
    'in.tasks': '週期性任務（週期 ≥ 執行時間）',
    'in.limit': '{min}–{max} 個任務，週期 2–24',
    'in.period': '週期（p）',
    'in.exec': '執行（c）',
    'in.add': '+ 新增任務',
    'in.remove': '移除',
    'in.removeOf': '移除 {id}',
    'in.intrLat': '中斷延遲',
    'in.dispLat': '派送延遲',
    'm.util': 'CPU 使用率 U',
    'm.bound': 'RM / EDF 上限',
    'm.misses': '錯過截止時間',
    'm.preemptions': '搶占次數',
    'm.latency': '總事件延遲',
  },
});

export type StringKey = keyof (typeof strings)['en'];
