import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'Starting from 0, what is counter after two increments and one decrement?',
      'zh-TW': '從 0 開始，執行兩次加一與一次減一後，counter 是多少？',
    },
    answer: 1,
    explanation: { en: '0 + 1 + 1 − 1 = 1.', 'zh-TW': '0 + 1 + 1 − 1 = 1。' },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why store user actions as an array instead of mutating React state directly?',
      'zh-TW': '為什麼要把使用者操作存成動作陣列，而不是直接修改 React 狀態？',
    },
    options: [
      {
        en: 'It enables deterministic replay, scrubbing, undo and unit tests',
        'zh-TW': '可以支援確定性重播、任意跳步、復原與單元測試',
      },
      { en: 'React cannot store numbers in state', 'zh-TW': 'React 無法在 state 中儲存數字' },
    ],
    answer: 0,
    explanation: {
      en: 'Reducing an action list through a pure engine preserves the Engine → Trace → Player → View separation.',
      'zh-TW':
        '透過純函式引擎將動作列表歸約成 Trace，就能維持 Engine → Trace → Player → View 分離。',
    },
  },
];

export default quiz;
