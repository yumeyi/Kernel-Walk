import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What does a barrier guarantee?',
      'zh-TW': '屏障（barrier）保證了什麼？',
    },
    options: [
      {
        en: 'Nobody continues until all N threads have arrived',
        'zh-TW': '在全部 N 個執行緒到達之前，沒有人能通過',
      },
      {
        en: 'Threads leave the barrier in the order they arrived',
        'zh-TW': '執行緒會依照到達的順序離開屏障',
      },
      {
        en: 'Only one thread at a time is inside the barrier',
        'zh-TW': '同一時間只有一個執行緒可以待在屏障內',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A barrier separates phases of a parallel computation (for example the steps of a simulation) so that nobody starts phase k + 1 while somebody is still working on phase k.',
      'zh-TW':
        '屏障用來分隔平行運算的各個階段（例如模擬的每個時間步），讓任何人都不會在別人還在做第 k 階段時，就開始第 k + 1 階段。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'Three threads use the correct barrier for two rounds. What is the value of gen when all of them have finished?',
      'zh-TW': '三個執行緒使用正確的屏障執行兩個回合。全部完成時，gen 的值是多少？',
    },
    answer: 2,
    explanation: {
      en: 'Each round the last arrival increments gen once, so after two rounds gen = 2 (and count is back at 0).',
      'zh-TW':
        '每個回合最後到達的執行緒會把 gen 加一次，所以兩個回合之後 gen = 2（count 回到 0）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does the barrier without a generation counter fail in the second round?',
      'zh-TW': '為什麼沒有世代計數器的屏障在第二回合會失效？',
    },
    options: [
      {
        en: 'count was never reset, so `while (count < N)` is already false: nobody waits',
        'zh-TW': 'count 從未重設，所以 `while (count < N)` 一開始就是假的：沒有人會等待',
      },
      {
        en: 'The last thread’s broadcast is lost because nobody is waiting on the condition yet',
        'zh-TW': '最後一個執行緒送出 broadcast 時還沒有人在條件上等待，喚醒訊號因此遺失',
      },
      { en: 'The broadcast wakes only one thread', 'zh-TW': 'broadcast 只喚醒一個執行緒' },
    ],
    answer: 0,
    explanation: {
      en: 'A one-shot barrier can only be used once. Resetting count alone is not enough either: a woken sleeper rechecks `count < N`, sees 0 and sleeps again. The generation number is what tells a waiter that *its* round is over.',
      'zh-TW':
        '一次性的屏障只能用一次。光是重設 count 也不夠：被喚醒的睡眠者重新檢查 `count < N`，看到 0 又回去睡。世代編號才能告訴等待者「*它的*那一回合」已經結束。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is the barrier’s wait written as `while (gen == my) wait(...)` rather than `if`?',
      'zh-TW': '為什麼屏障的等待寫成 `while (gen == my) wait(...)` 而不是 `if`？',
    },
    options: [
      {
        en: 'Mesa semantics (and spurious wake-ups): a woken thread must re-check that its generation has really ended',
        'zh-TW': 'Mesa 語意（以及假喚醒）：被喚醒的執行緒必須重新確認它的世代真的結束了',
      },
      {
        en: 'With `if`, broadcast would wake only one waiter, so a loop is needed to wake the rest',
        'zh-TW': '用 `if` 時 broadcast 只會喚醒一個等待者，需要迴圈才能依序喚醒其他人',
      },
      { en: 'if is not allowed with broadcast', 'zh-TW': 'if 不能和 broadcast 一起用' },
    ],
    answer: 0,
    explanation: {
      en: 'The same rule as in the monitors lesson: always re-check the condition after waking.',
      'zh-TW': '與 monitor（監視器）那一課的規則相同：醒來後一定要重新檢查條件。',
    },
  },
];

export default quiz;
