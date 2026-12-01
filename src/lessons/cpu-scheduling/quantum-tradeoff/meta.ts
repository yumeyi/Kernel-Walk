import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'quantum-tradeoff',
  chapter: 'cpu-scheduling',
  order: 30,
  type: 'calc',
  level: 1,
  title: { en: 'Convoy Effect & RR Quantum Trade-off', 'zh-TW': '護航效應與 RR 時間配額取捨' },
  summary: {
    en: 'Slide the Round Robin time quantum and context-switch cost to see how they affect turnaround time, response time, and CPU utilization.',
    'zh-TW':
      '調整循環排程（RR）的時間配額與 context switch 成本，觀察周轉時間、回應時間與 CPU 使用率如何消長。',
  },
  tags: [
    'round robin',
    'quantum',
    'convoy effect',
    'context switch',
    'turnaround',
    'response time',
    '時間配額',
    '護航效應',
  ],
  prerequisites: ['cpu-scheduler'],
  references: [
    'Corbató, Merwin-Daggett, Daley — An Experimental Time-Sharing System, AFIPS Spring Joint Computer Conference, 1962',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 7 (Scheduling: Introduction)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
