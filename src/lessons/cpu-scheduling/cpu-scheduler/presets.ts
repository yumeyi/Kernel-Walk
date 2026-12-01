import type { Localized } from '@/i18n/locales';
import type { ProcessSpec, SchedulerConfig, SchedulerInput } from './engine';

export const DEFAULT_CONFIG: SchedulerConfig = {
  algorithm: 'fcfs',
  quantum: 4,
  mlfqQuanta: [4, 8],
  aging: 0,
  contextSwitch: 0,
};

const procs = (rows: [number, number, number?, number?][]): ProcessSpec[] =>
  rows.map(([arrival, burst, priority = 0, queue = 0], i) => ({
    id: `P${i + 1}`,
    arrival,
    burst,
    priority,
    queue,
  }));

export interface Preset {
  id: string;
  label: Localized;
  input: SchedulerInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'fcfs-convoy',
    label: { en: 'FCFS convoy effect (24, 3, 3)', 'zh-TW': 'FCFS 護航效應（24, 3, 3）' },
    input: {
      processes: procs([
        [0, 24],
        [0, 3],
        [0, 3],
      ]),
      config: { ...DEFAULT_CONFIG, algorithm: 'fcfs' },
    },
  },
  {
    id: 'sjf',
    label: { en: 'SJF with staggered arrivals', 'zh-TW': 'SJF：到達時間不同' },
    input: {
      processes: procs([
        [0, 9],
        [1, 4],
        [3, 1],
        [5, 3],
      ]),
      config: { ...DEFAULT_CONFIG, algorithm: 'sjf' },
    },
  },
  {
    id: 'srtf',
    label: { en: 'SRTF on the same processes', 'zh-TW': 'SRTF：同一組行程' },
    input: {
      processes: procs([
        [0, 9],
        [1, 4],
        [3, 1],
        [5, 3],
      ]),
      config: { ...DEFAULT_CONFIG, algorithm: 'srtf' },
    },
  },
  {
    id: 'priority',
    label: { en: 'Priority scheduling (5 processes)', 'zh-TW': '優先權排程（5 個行程）' },
    input: {
      processes: procs([
        [0, 6, 2],
        [0, 3, 4],
        [0, 8, 1],
        [0, 2, 5],
        [0, 4, 3],
      ]),
      config: { ...DEFAULT_CONFIG, algorithm: 'priority' },
    },
  },
  {
    id: 'starvation',
    label: { en: 'Starvation — then turn on aging', 'zh-TW': '飢餓現象——再開啟老化' },
    input: {
      // A priority-1 job every 3 ticks keeps the CPU busy until 21: with aging 0 P2 waits 21,
      // with aging 2 it climbs from 5 to 1 by t = 8 and runs at 9 (engine.test.ts).
      processes: procs([
        [0, 3, 1],
        [0, 2, 5],
        [3, 3, 1],
        [6, 3, 1],
        [9, 3, 1],
        [12, 3, 1],
        [15, 3, 1],
        [18, 3, 1],
      ]),
      config: { ...DEFAULT_CONFIG, algorithm: 'priority-p', aging: 0 },
    },
  },
  {
    id: 'rr',
    label: { en: 'Round robin, q = 4 (24, 3, 3)', 'zh-TW': 'RR，q = 4（24, 3, 3）' },
    input: {
      processes: procs([
        [0, 24],
        [0, 3],
        [0, 3],
      ]),
      config: { ...DEFAULT_CONFIG, algorithm: 'rr', quantum: 4 },
    },
  },
  {
    id: 'rr-cs',
    label: { en: 'Small quantum + switch cost', 'zh-TW': '小配額 + 切換成本' },
    input: {
      processes: procs([
        [0, 6],
        [1, 4],
        [2, 5],
      ]),
      config: { ...DEFAULT_CONFIG, algorithm: 'rr', quantum: 1, contextSwitch: 1 },
    },
  },
  {
    id: 'mlq',
    label: { en: 'MLQ: foreground vs background', 'zh-TW': 'MLQ：前景與背景' },
    input: {
      processes: procs([
        [0, 8, 0, 1],
        [1, 3, 0, 0],
        [3, 6, 0, 1],
        [6, 2, 0, 0],
        [9, 3, 0, 0],
      ]),
      config: { ...DEFAULT_CONFIG, algorithm: 'mlq', quantum: 2 },
    },
  },
  {
    id: 'mlfq',
    label: { en: 'MLFQ: CPU-bound vs interactive', 'zh-TW': 'MLFQ：CPU-bound 與互動式' },
    input: {
      processes: procs([
        [0, 20],
        [2, 3],
        [6, 2],
        [14, 3],
      ]),
      config: { ...DEFAULT_CONFIG, algorithm: 'mlfq', mlfqQuanta: [4, 8] },
    },
  },
];

export const LIMITS = {
  maxProcs: 8,
  arrival: [0, 50],
  burst: [1, 30],
  priority: [0, 9],
  quantum: [1, 20],
  cs: [0, 5],
  aging: [0, 20],
} as const;
