import type { Localized } from '@/i18n/locales';
import { emptyMatrix, type Graph, type Verdict } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  graph: Graph;
  verdict: Verdict;
}

function build(
  instances: number[],
  processes: number,
  requests: [number, number][],
  assigns: [number, number][],
): Graph {
  const request = emptyMatrix(processes, instances.length);
  const assign = emptyMatrix(processes, instances.length);
  for (const [p, r] of requests) request[p]![r]!++;
  for (const [p, r] of assigns) assign[p]![r]!++;
  return { instances, processes, request, assign };
}

export const PRESETS: Preset[] = [
  {
    id: 'deadlock',
    label: {
      en: 'Single instances, crossed requests: cycle = deadlock',
      'zh-TW': '每種資源一個實例、交叉請求：有環 = 死結',
    },
    graph: build(
      [1, 1],
      2,
      [
        [0, 1],
        [1, 0],
      ],
      [
        [0, 0],
        [1, 1],
      ],
    ),
    verdict: 'deadlock',
  },
  {
    id: 'no-cycle',
    label: {
      en: 'A waiting chain without a cycle: no deadlock',
      'zh-TW': '有等待鏈但沒有環：沒有死結',
    },
    graph: build(
      [1, 1, 1],
      3,
      [
        [0, 1],
        [1, 2],
      ],
      [
        [1, 1],
        [2, 2],
        [0, 0],
      ],
    ),
    verdict: 'no-cycle',
  },
  {
    id: 'cycle-safe',
    label: {
      en: 'Two instances each: a cycle, but P3 and P4 will release (no deadlock)',
      'zh-TW': '每種資源兩個實例：有環，但 P3 與 P4 會釋放（沒有死結）',
    },
    graph: build(
      [2, 2],
      4,
      [
        [0, 1],
        [1, 0],
      ],
      [
        [0, 0],
        [2, 0],
        [1, 1],
        [3, 1],
      ],
    ),
    verdict: 'cycle-safe',
  },
  {
    id: 'cycle-dead',
    label: {
      en: 'The same cycle when P3 and P4 also wait: now it is a deadlock',
      'zh-TW': '同樣的環，但 P3 與 P4 也在等待：現在是死結',
    },
    graph: build(
      [2, 2],
      4,
      [
        [0, 1],
        [1, 0],
        [2, 1],
        [3, 0],
      ],
      [
        [0, 0],
        [2, 0],
        [1, 1],
        [3, 1],
      ],
    ),
    verdict: 'deadlock',
  },
];
