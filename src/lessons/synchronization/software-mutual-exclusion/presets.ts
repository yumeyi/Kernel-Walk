import type { Localized } from '@/i18n/locales';
import type { Action, Algo, ProcId } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  algo: Algo;
  actions: Action[];
  /** What the schedule ends in (checked by the engine test). */
  expect: 'clean' | 'violation' | 'deadlock' | 'starved';
}

const seq = (...procs: ProcId[]): Action[] => procs.map((proc) => ({ proc }));

export const PRESETS: Preset[] = [
  {
    id: 'peterson',
    label: {
      en: 'Peterson: both want in, P1 politely waits',
      'zh-TW': 'Peterson：兩者同時想進入，P1 乖乖等待',
    },
    algo: 'peterson',
    actions: seq(0, 0, 0, 1, 1, 1, 0, 0, 1, 1),
    expect: 'clean',
  },
  {
    id: 'check-first',
    label: {
      en: 'Wait-then-flag: both slip into the critical section',
      'zh-TW': '先等待再舉旗：兩者都溜進臨界區',
    },
    algo: 'check-first',
    actions: seq(0, 1, 0, 1),
    expect: 'violation',
  },
  {
    id: 'flag-first',
    label: {
      en: 'Flag-then-wait: both raise flags and wait forever',
      'zh-TW': '先舉旗再等待：兩者都舉旗，永遠等下去',
    },
    algo: 'flag-first',
    actions: seq(0, 1, 0, 1),
    expect: 'deadlock',
  },
  {
    id: 'turn',
    label: {
      en: 'Strict alternation: P0 is blocked by an idle P1',
      'zh-TW': '嚴格輪替：P0 被閒置的 P1 阻塞',
    },
    algo: 'turn',
    actions: seq(0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0),
    expect: 'starved',
  },
  {
    id: 'bakery-broken',
    label: {
      en: 'Bakery without choosing: equal tickets, two winners',
      'zh-TW': '沒有 choosing 的 Bakery：號碼相同，兩個都當贏家',
    },
    algo: 'bakery-broken',
    actions: seq(0, 1, 1, 1, 0, 0),
    expect: 'violation',
  },
  {
    id: 'bakery',
    label: {
      en: 'Bakery: equal tickets are broken by process id',
      'zh-TW': 'Bakery：號碼相同時以行程編號決勝負',
    },
    algo: 'bakery',
    actions: seq(0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 1),
    expect: 'clean',
  },
  {
    id: 'blank',
    label: {
      en: 'Blank slate (Peterson, choose the schedule)',
      'zh-TW': '空白（Peterson，自己決定排程）',
    },
    algo: 'peterson',
    actions: [],
    expect: 'clean',
  },
];
