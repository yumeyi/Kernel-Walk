import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'A loop does pthread_create(&tid[i], NULL, worker, &i) for i = 0, 1, 2, and each worker prints *(int *)arg. What is wrong?',
      'zh-TW':
        '迴圈對 i = 0、1、2 執行 pthread_create(&tid[i], NULL, worker, &i)，每個 worker 印出 *(int *)arg。哪裡有問題？',
    },
    options: [
      {
        en: 'All threads receive the address of the same variable, which main keeps changing — a data race',
        'zh-TW': '所有執行緒拿到同一個變數的位址，而 main 一直在改它，這是資料競爭',
      },
      {
        en: 'pthread_create cannot take a pointer argument',
        'zh-TW': 'pthread_create 不能接受指標參數',
      },
      {
        en: 'The threads will not start until main calls pthread_join, by which time i is 3',
        'zh-TW': '執行緒要等 main 呼叫 pthread_join 才開始，那時 i 已經是 3',
      },
      {
        en: 'Nothing: each thread gets a copy of i',
        'zh-TW': '沒有問題：每個執行緒都拿到 i 的副本',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Only the pointer is copied, not the value it points to. Give each thread its own argument (an array element, a malloc’d struct) or pass a small integer by value.',
      'zh-TW':
        '被複製的只有指標，而不是它指向的值。要給每個執行緒各自的參數（陣列元素、malloc 出來的結構），或以值傳遞小整數。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does pthread_join(t, &res) do?',
      'zh-TW': 'pthread_join(t, &res) 做什麼？',
    },
    options: [
      {
        en: 'Waits for t to end, stores its return value in res and frees its resources',
        'zh-TW': '等待 t 結束，把它的回傳值存進 res，並釋放它的資源',
      },
      { en: 'Starts thread t', 'zh-TW': '啟動執行緒 t' },
      { en: 'Terminates thread t immediately', 'zh-TW': '立刻終止執行緒 t' },
      {
        en: 'Moves t’s return value onto the caller’s stack, then lets t keep running',
        'zh-TW': '把 t 的回傳值搬到呼叫者的 stack 上，然後讓 t 繼續執行',
      },
    ],
    answer: 0,
    explanation: {
      en: 'If t has already finished, the call returns immediately. A thread that is never joined (or detached) keeps its resources until the process ends.',
      'zh-TW':
        '如果 t 已經結束，呼叫會立刻返回。從未被 join（或分離）的執行緒會一直占著資源直到行程結束。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'main creates a detached thread that takes a second, then main executes return 0. What happens to the thread?',
      'zh-TW': 'main 建立了一個要花一秒的分離執行緒，接著 main 執行 return 0。該執行緒會怎麼樣？',
    },
    options: [
      {
        en: 'It is killed: returning from main calls exit(), which ends the whole process',
        'zh-TW': '它會被終止：從 main 返回會呼叫 exit()，結束整個行程',
      },
      {
        en: 'It keeps running and finishes, because a detached thread outlives main',
        'zh-TW': '它會繼續執行到結束，因為分離的執行緒比 main 活得更久',
      },
      { en: 'main waits for it automatically', 'zh-TW': 'main 會自動等它' },
      { en: 'It becomes a zombie thread', 'zh-TW': '它變成殭屍執行緒' },
    ],
    answer: 0,
    explanation: {
      en: 'Ending main with pthread_exit(NULL) instead ends only the main thread; the process lives until the last thread finishes.',
      'zh-TW':
        '如果改用 pthread_exit(NULL) 結束 main，則只有 main 執行緒結束；行程會活到最後一個執行緒結束。',
    },
  },
];

export default quiz;
