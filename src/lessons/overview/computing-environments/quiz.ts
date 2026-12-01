import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What distinguishes a hard real-time system from a soft one?',
      'zh-TW': '硬即時系統（real-time system）與軟即時系統的差別是什麼？',
    },
    options: [
      {
        en: 'Missing a deadline is a system failure rather than just lower quality',
        'zh-TW': '錯過截止時間就是系統故障，而不只是品質降低',
      },
      {
        en: 'It must respond within microseconds, while a soft system may take milliseconds',
        'zh-TW': '它必須在幾微秒內回應，軟性系統則可以花上幾毫秒',
      },
      { en: 'It has no operating system', 'zh-TW': '它沒有作業系統' },
      { en: 'It runs only one task', 'zh-TW': '它只執行一個工作' },
    ],
    answer: 0,
    explanation: {
      en: '“Real-time” does not mean “fast”; it means predictable. Hard real-time systems must guarantee every deadline.',
      'zh-TW':
        '「即時」不等於「快」，而是「可預測」。硬即時系統必須保證每一個截止時間（deadline）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the key difference between a cluster and an SMP (symmetric multiprocessing) machine?',
      'zh-TW':
        '叢集（cluster）與 SMP（symmetric multiprocessing，對稱多處理）機器的關鍵差別是什麼？',
    },
    options: [
      {
        en: 'A cluster’s nodes each have their own memory and OS and communicate by messages over a network',
        'zh-TW': '叢集的每個節點有自己的記憶體與作業系統，透過網路以訊息溝通',
      },
      {
        en: 'A cluster shares one memory and one OS image, while SMP cores each run their own OS',
        'zh-TW': '叢集共用一份記憶體與作業系統，SMP 的每個 CPU 核心則各跑自己的作業系統',
      },
      { en: 'SMP machines cannot run Linux', 'zh-TW': 'SMP 機器不能執行 Linux' },
      { en: 'Clusters cannot tolerate failures', 'zh-TW': '叢集無法容忍故障' },
    ],
    answer: 0,
    explanation: {
      en: 'SMP cores share one memory under one OS image; cluster nodes are separate computers working together.',
      'zh-TW':
        'SMP 的 CPU 核心在一個作業系統映像下共用同一份記憶體；叢集的節點則是彼此合作的獨立電腦。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which system type fits a service with sudden, short-lived spikes of demand best?',
      'zh-TW': '哪種系統類型最適合需求突然暴增、又很快退去的服務？',
    },
    options: [
      { en: 'Cloud computing with on-demand resources', 'zh-TW': '依需求取得資源的雲端運算' },
      { en: 'A single embedded controller', 'zh-TW': '單一嵌入式控制器' },
      {
        en: 'A hard real-time system that reserves capacity for the worst case',
        'zh-TW': '預留最壞情況容量的硬即時系統',
      },
      { en: 'A batch system', 'zh-TW': '批次系統' },
    ],
    answer: 0,
    explanation: {
      en: 'Elastic capacity means paying for the peak only while it lasts.',
      'zh-TW': '彈性容量代表只在尖峰持續期間為尖峰付費。',
    },
  },
];

export default quiz;
