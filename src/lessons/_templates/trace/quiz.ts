import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: { en: 'What is the sum of 1, 2 and 3?', 'zh-TW': '1、2、3 的總和是多少？' },
    answer: 6,
    explanation: { en: '1 + 2 + 3 = 6.', 'zh-TW': '1 + 2 + 3 = 6。' },
  },
];

export default quiz;
