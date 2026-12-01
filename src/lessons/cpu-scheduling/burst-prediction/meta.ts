import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'burst-prediction',
  chapter: 'cpu-scheduling',
  order: 40,
  type: 'calc',
  level: 1,
  title: { en: 'CPU Burst Prediction', 'zh-TW': 'CPU burst 長度預測' },
  summary: {
    en: 'Explore exponential averaging τₙ₊₁ = αtₙ + (1−α)τₙ to see how α trades off reaction speed against smoothing out outlier CPU bursts.',
    'zh-TW': '調整指數平均法 τₙ₊₁ = αtₙ + (1−α)τₙ 的權重 α，觀察預測如何兼顧反應速度與雜訊平滑。',
  },
  tags: [
    'sjf',
    'burst prediction',
    'exponential averaging',
    'alpha',
    'EWMA',
    '指數平均',
    '爆發長度', // term-ok: zh search alias
  ],
  prerequisites: ['cpu-scheduler'],
  references: [
    'Linux kernel source — kernel/sched/pelt.c (Per-Entity Load Tracking, geometric decay)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
