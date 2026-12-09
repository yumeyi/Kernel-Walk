import type { Localized } from '@/i18n/locales';

export type View = 'bursts' | 'decisions' | 'metrics';
export const VIEWS: readonly View[] = ['bursts', 'decisions', 'metrics'];

/* ---------- CPU–I/O burst cycle ---------- */

export interface BurstSegment {
  kind: 'cpu' | 'io';
  /** Length in ms. */
  len: number;
}

export type BurstId = 'cpu-bound' | 'io-bound';

export interface BurstProfile {
  id: BurstId;
  name: Localized;
  segments: BurstSegment[];
  detail: Localized;
  scheduling: Localized;
}

export const BURSTS: Record<BurstId, BurstProfile> = {
  'cpu-bound': {
    id: 'cpu-bound',
    name: { en: 'CPU-bound (e.g. video encoding)', 'zh-TW': 'CPU-bound（例如影片編碼）' },
    segments: [
      { kind: 'cpu', len: 18 },
      { kind: 'io', len: 2 },
      { kind: 'cpu', len: 20 },
      { kind: 'io', len: 2 },
      { kind: 'cpu', len: 16 },
    ],
    detail: {
      en: 'A few long CPU bursts separated by short I/O waits. If it ran alone it would keep the CPU busy most of the time.',
      'zh-TW':
        '少數幾段很長的 CPU burst，中間只夾著短短的 I/O 等待。單獨執行時，CPU 大部分時間都在忙。',
    },
    scheduling: {
      en: 'Gets long uninterrupted slices; a preemptive scheduler must cut it off so that others are not starved.',
      'zh-TW': '會一次占用很長的時間；可搶占的排程器必須中途把 CPU 收回，其他行程才不會飢餓。',
    },
  },
  'io-bound': {
    id: 'io-bound',
    name: { en: 'I/O-bound (e.g. a text editor)', 'zh-TW': 'I/O-bound（例如文字編輯器）' },
    segments: [
      { kind: 'cpu', len: 2 },
      { kind: 'io', len: 9 },
      { kind: 'cpu', len: 1 },
      { kind: 'io', len: 10 },
      { kind: 'cpu', len: 2 },
      { kind: 'io', len: 9 },
      { kind: 'cpu', len: 1 },
    ],
    detail: {
      en: 'Short, frequent CPU bursts, each followed by a long wait for the keyboard, disk or network.',
      'zh-TW': '很多段極短的 CPU burst，每次之後都要長時間等待鍵盤、磁碟或網路。',
    },
    scheduling: {
      en: 'Should be dispatched quickly whenever it becomes ready: it uses the CPU only briefly, then frees it, and delaying it leaves the I/O device idle.',
      'zh-TW': '一變成就緒就應盡快派送：它只用一下 CPU 就會讓出，而延遲它會讓 I/O 裝置閒置。',
    },
  },
};

export function cpuShare(p: BurstProfile): number {
  const total = p.segments.reduce((a, s) => a + s.len, 0);
  const cpu = p.segments.filter((s) => s.kind === 'cpu').reduce((a, s) => a + s.len, 0);
  return total === 0 ? 0 : cpu / total;
}

/* ---------- When may the scheduler run? ---------- */

export type DecisionId = 'block' | 'timeout' | 'wake' | 'exit';
export const DECISIONS: readonly DecisionId[] = ['block', 'timeout', 'wake', 'exit'];

export interface Decision {
  id: DecisionId;
  /** Number shown on the diagram. */
  n: number;
  name: Localized;
  from: 'running' | 'waiting';
  to: 'ready' | 'waiting' | 'terminated';
  /** The running process gives up the CPU by itself, so a new choice is unavoidable. */
  forced: boolean;
  detail: Localized;
}

export const DECISION_INFO: Record<DecisionId, Decision> = {
  block: {
    id: 'block',
    n: 1,
    name: { en: 'Running → Waiting', 'zh-TW': '執行 → 等待' },
    from: 'running',
    to: 'waiting',
    forced: true,
    detail: {
      en: 'The process starts an I/O request or waits for an event. It cannot use the CPU, so the scheduler must pick someone else. Even a non-preemptive system schedules here.',
      'zh-TW':
        '行程發出 I/O 請求或等待某個事件，無法再使用 CPU，排程器一定得選別人。即使是不可搶占的系統也會在這裡排程。',
    },
  },
  timeout: {
    id: 'timeout',
    n: 2,
    name: { en: 'Running → Ready', 'zh-TW': '執行 → 就緒' },
    from: 'running',
    to: 'ready',
    forced: false,
    detail: {
      en: 'The timer interrupt fires (quantum used up), or a higher-priority process was just made ready. The running process is still able to run — the kernel takes the CPU away. Only a preemptive scheduler decides here.',
      'zh-TW':
        '計時器中斷發生（時間配額用完），或剛有更高優先權的行程變成就緒。執行中的行程其實還能跑，是核心把 CPU 收回。只有可搶占的排程器會在這裡做決定。',
    },
  },
  wake: {
    id: 'wake',
    n: 3,
    name: { en: 'Waiting → Ready', 'zh-TW': '等待 → 就緒' },
    from: 'waiting',
    to: 'ready',
    forced: false,
    detail: {
      en: 'An I/O completion interrupt wakes a process. The CPU is busy with someone else, so a non-preemptive scheduler lets it wait in the ready queue until the running process blocks or exits (transition 1 or 4); a preemptive one may switch to it right away if it is more important.',
      'zh-TW':
        'I/O 完成中斷喚醒了某個行程。此時 CPU 正被別人使用：不可搶占的排程器讓它在就緒佇列等，直到執行中的行程阻塞或結束（轉換 1 或 4）；可搶占的排程器若認為它更重要，可以立刻切換過去。',
    },
  },
  exit: {
    id: 'exit',
    n: 4,
    name: { en: 'Running → Terminated', 'zh-TW': '執行 → 終止' },
    from: 'running',
    to: 'terminated',
    forced: true,
    detail: {
      en: 'The process finishes (or is killed). The CPU is free, so the scheduler must choose the next process. Like case 1, this is a decision both kinds of scheduler make.',
      'zh-TW':
        '行程結束（或被終止），CPU 空了，排程器一定得選下一個。和情況 1 一樣，兩種排程器都會在這裡決定。',
    },
  },
};

/** Non-preemptive systems schedule only when the running process gives up the CPU itself. */
export function schedulesAt(id: DecisionId, preemptive: boolean): boolean {
  return preemptive || DECISION_INFO[id].forced;
}

/**
 * Code marks of a transition: in a non-preemptive kernel the timer and wake-up handlers stop at
 * their `if (preemptive && …)`, so the branch that calls schedule() is not lit (L-U08-02).
 */
export function decisionMarks(id: DecisionId, preemptive: boolean): string[] {
  return schedulesAt(id, preemptive) && (id === 'timeout' || id === 'wake')
    ? [id, `${id}-preempt`]
    : [id];
}

/* ---------- Timing metrics on one process's timeline ---------- */

export type MetricId = 'arrival' | 'dispatch' | 'response' | 'waiting' | 'turnaround' | 'burst';
export const METRICS: readonly MetricId[] = [
  'arrival',
  'dispatch',
  'response',
  'waiting',
  'turnaround',
  'burst',
];

export type TimelineKind = 'ready' | 'dispatch' | 'run';
export interface TimelineSegment {
  kind: TimelineKind;
  start: number;
  end: number;
}

/** One process: arrives at 2, is dispatched twice, needs 5 ms of CPU in total. */
export const TIMELINE: { arrival: number; segments: TimelineSegment[] } = {
  arrival: 2,
  segments: [
    { kind: 'ready', start: 2, end: 5 },
    { kind: 'dispatch', start: 5, end: 6 },
    { kind: 'run', start: 6, end: 9 },
    { kind: 'ready', start: 9, end: 12 },
    { kind: 'dispatch', start: 12, end: 13 },
    { kind: 'run', start: 13, end: 15 },
  ],
};

export interface TimelineMetrics {
  arrival: number;
  completion: number;
  burst: number;
  firstRun: number;
  response: number;
  turnaround: number;
  waiting: number;
  dispatchTotal: number;
}

/**
 * waiting = time spent ready (including the dispatcher latency before each run) = turnaround − burst.
 * response = first time on the CPU − arrival.
 */
export function timelineMetrics(
  arrival: number,
  segments: readonly TimelineSegment[],
): TimelineMetrics {
  const run = segments.filter((s) => s.kind === 'run');
  const burst = run.reduce((a, s) => a + (s.end - s.start), 0);
  const completion = segments.reduce((a, s) => Math.max(a, s.end), arrival);
  const firstRun = run.length ? Math.min(...run.map((s) => s.start)) : completion;
  const dispatchTotal = segments
    .filter((s) => s.kind === 'dispatch')
    .reduce((a, s) => a + (s.end - s.start), 0);
  const turnaround = completion - arrival;
  return {
    arrival,
    completion,
    burst,
    firstRun,
    response: firstRun - arrival,
    turnaround,
    waiting: turnaround - burst,
    dispatchTotal,
  };
}

export interface MetricInfo {
  id: MetricId;
  name: Localized;
  formula: Localized;
  detail: Localized;
  /** Time spans to highlight on the timeline [start, end]. */
  spans: (m: TimelineMetrics, segs: readonly TimelineSegment[]) => [number, number][];
}

export const METRIC_INFO: Record<MetricId, MetricInfo> = {
  arrival: {
    id: 'arrival',
    name: { en: 'Arrival time', 'zh-TW': '到達時間' },
    formula: { en: 'arrival = 2', 'zh-TW': '到達 = 2' },
    detail: {
      en: 'The moment the process enters the ready queue for the first time. All other times are measured from here.',
      'zh-TW': '行程第一次進入就緒佇列的時刻，其他時間都從這裡算起。',
    },
    spans: (m) => [[m.arrival, m.arrival]],
  },
  dispatch: {
    id: 'dispatch',
    name: { en: 'Dispatch latency', 'zh-TW': '派送延遲' },
    formula: {
      en: 'latency = 1 ms per dispatch; dispatched twice → 1 + 1 = 2 ms',
      'zh-TW': '每次派送延遲 1 ms；派送兩次 → 1 + 1 = 2 ms',
    },
    detail: {
      en: 'The time the dispatcher needs to stop one process and start another: a context switch, a switch to user mode and a jump to the right instruction. The CPU does no useful work meanwhile, so it should be as small as possible. Here it is counted as waiting time of the process being dispatched.',
      'zh-TW':
        '派送器停止一個行程、啟動另一個所花的時間：context switch、切回使用者模式、跳到正確的指令。這段時間 CPU 沒做有用的事，越短越好。這裡把它算在被派送行程的等待時間裡。',
    },
    spans: (_m, segs) =>
      segs.filter((s) => s.kind === 'dispatch').map((s) => [s.start, s.end] as [number, number]),
  },
  response: {
    id: 'response',
    name: { en: 'Response time', 'zh-TW': '回應時間' },
    formula: {
      en: 'response = first run − arrival = 6 − 2 = 4',
      'zh-TW': '回應 = 第一次執行 − 到達 = 6 − 2 = 4',
    },
    detail: {
      en: 'Time from arrival until the process first gets the CPU (some books measure until the first output). It matters most for interactive programs.',
      'zh-TW': '從到達到第一次拿到 CPU 的時間（有些書算到第一次輸出）。對互動式程式最重要。',
    },
    spans: (m) => [[m.arrival, m.firstRun]],
  },
  waiting: {
    id: 'waiting',
    name: { en: 'Waiting time', 'zh-TW': '等待時間' },
    formula: {
      en: 'waiting = turnaround − burst = 13 − 5 = 8',
      'zh-TW': '等待 = 周轉 − burst = 13 − 5 = 8',
    },
    detail: {
      en: 'The total time spent in the ready queue (the highlighted parts). Scheduling affects only this part — it cannot change how long the process needs the CPU or the I/O.',
      'zh-TW':
        '待在就緒佇列的總時間（標示的部分）。排程只能影響這一段，無法改變行程需要多少 CPU 或 I/O 時間。',
    },
    spans: (_m, segs) =>
      segs.filter((s) => s.kind !== 'run').map((s) => [s.start, s.end] as [number, number]),
  },
  turnaround: {
    id: 'turnaround',
    name: { en: 'Turnaround time', 'zh-TW': '周轉時間' },
    formula: {
      en: 'turnaround = completion − arrival = 15 − 2 = 13',
      'zh-TW': '周轉 = 完成 − 到達 = 15 − 2 = 13',
    },
    detail: {
      en: 'From arrival to completion: waiting in the ready queue plus running (plus any I/O waits, which this example leaves out).',
      'zh-TW': '從到達到完成：在就緒佇列等待加上執行（再加上 I/O 等待；本範例沒有 I/O）。',
    },
    spans: (m) => [[m.arrival, m.completion]],
  },
  burst: {
    id: 'burst',
    name: { en: 'CPU burst', 'zh-TW': 'CPU burst' },
    formula: { en: 'burst = 3 + 2 = 5', 'zh-TW': 'burst = 3 + 2 = 5' },
    detail: {
      en: 'The CPU time the process actually uses. The process was preempted once, so its burst is split into two runs.',
      'zh-TW': '行程實際使用的 CPU 時間。這個行程被搶占過一次，所以執行時間被分成兩段。',
    },
    spans: (_m, segs) =>
      segs.filter((s) => s.kind === 'run').map((s) => [s.start, s.end] as [number, number]),
  },
};
