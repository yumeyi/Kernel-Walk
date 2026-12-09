import type { Localized } from '@/i18n/locales';

export const MODES = ['windows', 'solaris'] as const;
export type CaseOs = (typeof MODES)[number];

export type WinBandId = 'realtime' | 'variable' | 'zero-page';
export type SolBandId = 'interrupt' | 'rt' | 'sys' | 'ts-ia';
export type BandId = WinBandId | SolBandId;

export const WIN_CLASSES = [
  'idle',
  'below-normal',
  'normal',
  'above-normal',
  'high',
  'realtime',
] as const;
export type WinClass = (typeof WIN_CLASSES)[number];

export const WIN_RELATIVES = [
  'idle',
  'lowest',
  'below-normal',
  'normal',
  'above-normal',
  'highest',
  'time-critical',
] as const;
export type WinRelative = (typeof WIN_RELATIVES)[number];

export const WIN32_BASE: Record<WinClass, Record<WinRelative, number>> = {
  idle: {
    idle: 1,
    lowest: 2,
    'below-normal': 3,
    normal: 4,
    'above-normal': 5,
    highest: 6,
    'time-critical': 15,
  },
  'below-normal': {
    idle: 1,
    lowest: 4,
    'below-normal': 5,
    normal: 6,
    'above-normal': 7,
    highest: 8,
    'time-critical': 15,
  },
  normal: {
    idle: 1,
    lowest: 6,
    'below-normal': 7,
    normal: 8,
    'above-normal': 9,
    highest: 10,
    'time-critical': 15,
  },
  'above-normal': {
    idle: 1,
    lowest: 8,
    'below-normal': 9,
    normal: 10,
    'above-normal': 11,
    highest: 12,
    'time-critical': 15,
  },
  high: {
    idle: 1,
    lowest: 11,
    'below-normal': 12,
    normal: 13,
    'above-normal': 14,
    highest: 15,
    'time-critical': 15,
  },
  realtime: {
    idle: 16,
    lowest: 22,
    'below-normal': 23,
    normal: 24,
    'above-normal': 25,
    highest: 26,
    'time-critical': 31,
  },
};

export type WinEvent = 'io-keyboard' | 'io-disk' | 'quantum-expire';

/** Apply Windows dynamic boost / decay rules to a thread's current priority. */
export function applyWindowsEvent(base: number, current: number, event: WinEvent): number {
  if (base >= 16) return base; // Real-time band is never boosted or decayed.
  if (base <= 0) return 0; // Zero-page thread stays at 0.
  if (event === 'io-keyboard') {
    return Math.max(current, Math.min(15, base + 6));
  }
  if (event === 'io-disk') {
    return Math.max(current, Math.min(15, base + 1));
  }
  return Math.max(base, current - 1);
}

/**
 * The code line an event runs (M-U08-04): a real-time thread leaves the boost handler at its early
 * return; a decay at the base only tests its condition. A boost that changes nothing (already at
 * 15) still runs the `max` assignment.
 */
export function windowsEventMark(base: number, current: number, event: WinEvent): string {
  if (event === 'quantum-expire')
    return base < 16 && current > base ? 'win-decay' : 'win-decay-check';
  return base >= 16 ? 'win-rt-skip' : 'win-boost';
}

export interface SolarisTsRow {
  prio: number;
  quantum: number;
  onExpire: number;
  onSleep: number;
}

/**
 * Every fifth row of the default Solaris/illumos `ts_dptbl` (usr/src/uts/common/disp/ts_dptbl.c),
 * the rows textbooks print. Quanta there are in clock ticks; at hz = 100 one tick is 10 ms.
 */
export const SOLARIS_TS_TABLE: readonly SolarisTsRow[] = [
  { prio: 0, quantum: 200, onExpire: 0, onSleep: 50 },
  { prio: 5, quantum: 200, onExpire: 0, onSleep: 50 },
  { prio: 10, quantum: 160, onExpire: 0, onSleep: 51 },
  { prio: 15, quantum: 160, onExpire: 5, onSleep: 51 },
  { prio: 20, quantum: 120, onExpire: 10, onSleep: 52 },
  { prio: 25, quantum: 120, onExpire: 15, onSleep: 52 },
  { prio: 30, quantum: 80, onExpire: 20, onSleep: 53 },
  { prio: 35, quantum: 80, onExpire: 25, onSleep: 54 },
  { prio: 40, quantum: 40, onExpire: 30, onSleep: 55 },
  { prio: 45, quantum: 40, onExpire: 35, onSleep: 56 },
  { prio: 50, quantum: 40, onExpire: 40, onSleep: 58 },
  { prio: 55, quantum: 40, onExpire: 45, onSleep: 58 },
  { prio: 59, quantum: 20, onExpire: 49, onSleep: 59 },
];

export function stepSolaris(
  rowIndex: number,
  event: 'expire' | 'sleep',
): { prio: number; rowIndex: number } {
  const safe = Math.max(0, Math.min(SOLARIS_TS_TABLE.length - 1, rowIndex));
  const row = SOLARIS_TS_TABLE[safe]!;
  const target = event === 'expire' ? row.onExpire : row.onSleep;
  return { prio: target, rowIndex: solarisBandFor(target).rowIndex };
}

/**
 * Find the SOLARIS_TS_TABLE row whose band contains an exact TS/IA priority (0–59): the last row
 * whose priority is ≤ prio. Each listed row stands for the priorities up to the next row
 * (e.g. 50–58 share the 40 ms quantum; only 59 gets 20 ms).
 */
export function solarisBandFor(prio: number): { row: SolarisTsRow; rowIndex: number } {
  let bestIdx = 0;
  for (let i = 0; i < SOLARIS_TS_TABLE.length; i++) {
    if (SOLARIS_TS_TABLE[i]!.prio <= prio) bestIdx = i;
  }
  return { row: SOLARIS_TS_TABLE[bestIdx]!, rowIndex: bestIdx };
}

/**
 * The full table has one row per priority, not one per band: ts_tqexp is the priority minus 10
 * (0 below 10, 49 for 59) and ts_slpret steps 50…59 as below. The rows textbooks print agree.
 */
const solarisExpire = (p: number) => (p >= 59 ? 49 : Math.max(0, p - 10));
const solarisSleep = (p: number) =>
  p >= 59
    ? 59
    : p >= 47
      ? 58
      : p === 46
        ? 57
        : p === 45
          ? 56
          : p >= 40
            ? 55
            : p >= 35
              ? 54
              : p >= 30
                ? 53
                : 50 + Math.floor(p / 10);

/** The full ts_dptbl row of an exact TS priority (0–59): what the next event really does. */
export function solarisRowFor(prio: number): SolarisTsRow {
  return {
    prio,
    quantum: solarisBandFor(prio).row.quantum,
    onExpire: solarisExpire(prio),
    onSleep: solarisSleep(prio),
  };
}

/**
 * The rows the stage lists: every fifth row, plus the exact row of `current` (marked `current`)
 * after its band row when `current` is not one of them.
 */
export function solarisTableRows(current: number): (SolarisTsRow & { current: boolean })[] {
  const rows: (SolarisTsRow & { current: boolean })[] = [];
  const listed = SOLARIS_TS_TABLE.some((r) => r.prio === current);
  const band = solarisBandFor(current).rowIndex;
  SOLARIS_TS_TABLE.forEach((r, i) => {
    rows.push({ ...r, current: r.prio === current });
    if (!listed && i === band) rows.push({ ...solarisRowFor(current), current: true });
  });
  return rows;
}

/** Advance an exact Solaris TS priority (0–59) with the default ts_dptbl values for that priority. */
export function stepSolarisPrio(
  prio: number,
  event: 'expire' | 'sleep',
): { prio: number; rowIndex: number; quantum: number } {
  const nextPrio = event === 'expire' ? solarisExpire(prio) : solarisSleep(prio);
  const nextBand = solarisBandFor(nextPrio);
  return { prio: nextPrio, rowIndex: nextBand.rowIndex, quantum: nextBand.row.quantum };
}

export interface BandMeta {
  id: BandId;
  os: CaseOs;
  range: string;
  title: Localized;
  policy: Localized;
  detail: Localized;
  marks: string[];
}

export const BANDS: readonly BandMeta[] = [
  {
    id: 'realtime',
    os: 'windows',
    range: '16–31',
    title: { en: 'Real-time class (16–31)', 'zh-TW': '即時類別（16–31）' },
    policy: {
      en: 'Fixed priority · no dynamic boosts',
      'zh-TW': '固定優先權 · 不自動調整',
    },
    detail: {
      en: 'Threads in REALTIME_PRIORITY_CLASS stay fixed at their base priority: Windows never applies dynamic I/O boosts or quantum decay, so they can preempt system services.',
      'zh-TW':
        'REALTIME_PRIORITY_CLASS 內的執行緒維持固定優先權，Windows 絕不會套用動態 I/O 提升或配額衰減，因此能搶占系統服務。',
    },
    marks: ['win-realtime'],
  },
  {
    id: 'variable',
    os: 'windows',
    range: '1–15',
    title: { en: 'Variable class (1–15)', 'zh-TW': '可變類別（1–15）' },
    policy: { en: 'Dynamic boost + decay', 'zh-TW': 'I/O 提升 + 配額衰減' },
    detail: {
      en: 'Normal user programs run here. Completing an I/O or keyboard wait temporarily boosts priority (capped at 15, never entering 16–31), then decays by 1 per expired quantum down to base.',
      'zh-TW':
        '一般應用程式多在此區間。等待 I/O 或鍵盤完成時會暫時提升優先權（上限為 15，不跨越進入 16–31），之後每用完一個配額減 1，直到回到基底優先權為止。',
    },
    marks: ['win-variable', 'win-boost', 'win-decay'],
  },
  {
    id: 'zero-page',
    os: 'windows',
    range: '0',
    title: { en: 'Zero-page memory thread (0)', 'zh-TW': 'Page 清零背景執行緒（0）' },
    policy: { en: 'Runs only when idle', 'zh-TW': '僅於全系統閒置時執行' },
    detail: {
      en: 'Priority 0 is reserved for the kernel’s zero-page thread that scrubs freed physical pages in the background whenever no other runnable thread exists.',
      'zh-TW':
        '優先權 0 專屬於核心的 page 清零執行緒，當全系統沒有其他可執行執行緒時在背景預先清零閒置的 frame。',
    },
    marks: ['win-zero'],
  },
  {
    id: 'interrupt',
    os: 'solaris',
    range: '160–169',
    title: { en: 'Interrupt threads (160–169)', 'zh-TW': '中斷執行緒（160–169）' },
    policy: { en: 'Highest global band', 'zh-TW': '最高全域優先權帶' },
    detail: {
      en: 'Solaris schedules interrupt service as kernel threads in the top 10 levels, above real-time threads, minimizing interrupt lockouts.',
      'zh-TW':
        'Solaris 將中斷服務實作為最頂層 10 個等級的核心執行緒，高於即時執行緒以維持極低的中斷回應延遲。',
    },
    marks: ['sol-intr'],
  },
  {
    id: 'rt',
    os: 'solaris',
    range: '100–159',
    title: { en: 'Real-time class (RT · 100–159)', 'zh-TW': '即時類別（RT · 100–159）' },
    policy: { en: 'Preempts system & TS', 'zh-TW': '可搶占系統與分時執行緒' },
    detail: {
      en: 'RT threads sit above kernel system threads so real-time deadlines take precedence even over ordinary kernel daemons.',
      'zh-TW': 'RT 執行緒高於一般核心系統執行緒，確保即時任務連系統常駐程式都能搶占。',
    },
    marks: ['sol-rt'],
  },
  {
    id: 'sys',
    os: 'solaris',
    range: '60–99',
    title: { en: 'System class (SYS · 60–99)', 'zh-TW': '系統類別（SYS · 60–99）' },
    policy: { en: 'Fixed kernel threads', 'zh-TW': '固定優先權核心任務' },
    detail: {
      en: 'Kernel threads such as pageout and filesystem flushers run here at fixed priority without time-sharing decay.',
      'zh-TW': '核心常駐工作（如記憶體 page 回收與檔案系統同步執行緒）在此以固定優先權運作。',
    },
    marks: ['sol-sys'],
  },
  {
    id: 'ts-ia',
    os: 'solaris',
    range: '0–59',
    title: {
      en: 'Time-sharing & Interactive (TS/IA · 0–59)',
      'zh-TW': '分時與互動類別（TS/IA · 0–59）',
    },
    policy: { en: 'Dispatch table driven', 'zh-TW': '由派送表動態調整' },
    detail: {
      en: 'Uses a lookup dispatch table: CPU-bound threads expire their quantum and drop priority (gaining longer quanta), while threads waking from I/O sleep jump into the 50–59 range with short 20–40 ms quanta.',
      'zh-TW':
        '透過派送表調整：用完配額的計算型任務降低優先權並換取更長配額；從睡眠醒來的互動任務則直接跳到 50–59 高優先區並獲得 20–40 ms 短配額。',
    },
    marks: ['sol-ts', 'sol-expire', 'sol-sleep'],
  },
];
