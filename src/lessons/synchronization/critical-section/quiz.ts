import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which section contains the code that touches the shared data?',
      'zh-TW': '哪一個區段包含存取共用資料的程式碼？',
    },
    options: [
      { en: 'Critical section', 'zh-TW': '臨界區' },
      { en: 'Entry section', 'zh-TW': '進入區' },
      { en: 'Remainder section', 'zh-TW': '剩餘區' },
    ],
    answer: 0,
    explanation: {
      en: 'The entry and exit sections are the synchronization protocol around it; the remainder section does not touch shared data.',
      'zh-TW': '進入區與離開區是包在它外面的同步協定；剩餘區不會碰共用資料。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Process P1 stays in its remainder section forever, and under the protocol P0 can then never enter its critical section a second time. Which requirement is violated?',
      'zh-TW':
        '行程 P1 永遠待在剩餘區，結果依照這個協定，P0 就再也無法第二次進入臨界區（critical section）。哪一項要求被違反？',
    },
    options: [
      { en: 'Progress', 'zh-TW': '前進性' },
      { en: 'Mutual exclusion', 'zh-TW': '互斥' },
      { en: 'Bounded waiting', 'zh-TW': '有限等待' },
    ],
    answer: 0,
    explanation: {
      en: 'Only processes that want to enter may take part in deciding who goes next. Strict alternation lets an idle process decide by doing nothing.',
      'zh-TW':
        '只有想進入的行程可以參與決定誰下一個進入。嚴格輪替卻讓閒置的行程靠「什麼都不做」做了決定。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does disabling interrupts not protect a critical section on a multicore kernel?',
      'zh-TW': '為什麼在多核心（multicore）的核心中，關閉中斷無法保護臨界區？',
    },
    options: [
      {
        en: 'It only stops preemption on the local CPU; other CPUs keep running and can enter the section',
        'zh-TW': '它只停止本地 CPU 上的搶占；其他 CPU 仍在執行，可以進入該區段',
      },
      {
        en: 'The interrupt controller re-enables interrupts after one tick, so preemption returns',
        'zh-TW': '中斷控制器一個 tick 後就會重新開啟中斷，搶占又回來了',
      },
      { en: 'Disabling interrupts is too fast', 'zh-TW': '關閉中斷太快了' },
    ],
    answer: 0,
    explanation: {
      en: 'Multiprocessor kernels use spinlocks, often together with disabling local interrupts so that an interrupt handler on the same CPU cannot deadlock on the lock.',
      'zh-TW':
        '多處理器（multiprocessor）核心使用自旋鎖（spinlock），通常再搭配關閉本地中斷，避免同一顆 CPU 上的 ISR（interrupt service routine，中斷處理常式）因為這把鎖而死結（deadlock）。',
    },
  },
];

export default quiz;
