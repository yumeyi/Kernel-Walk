import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'cpu-scheduler',
  chapter: 'cpu-scheduling',
  order: 20,
  type: 'sim',
  level: 2,
  title: { en: 'CPU Scheduling Simulator', 'zh-TW': 'CPU 排程模擬器' },
  summary: {
    en: 'Run FCFS, SJF, SRTF, priority, round robin, MLQ and MLFQ on your own processes and compare waiting, turnaround and response times.',
    'zh-TW':
      '用自己設定的行程執行 FCFS、SJF、SRTF、優先權、RR、MLQ 與 MLFQ，比較等待、周轉與回應時間。',
  },
  tags: ['scheduling', 'fcfs', 'sjf', 'srtf', 'priority', 'round robin', 'mlfq', 'gantt', '排程'],
  prerequisites: ['scheduling-basics'],
  references: [
    'Corbató, Merwin-Daggett, Daley — An Experimental Time-Sharing System, AFIPS Spring Joint Computer Conference, 1962',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 7–8 (Scheduling, MLFQ)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
