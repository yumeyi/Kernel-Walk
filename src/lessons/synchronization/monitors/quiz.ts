import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'mesa-if' },
    prompt: {
      en: 'Why must `wait` be called inside a `while` loop that re-checks the condition (Mesa semantics, POSIX, Java)?',
      'zh-TW':
        '為什麼（在 Mesa 語意、POSIX 與 Java 中）呼叫 `wait` 必須放在重新檢查條件的 `while` 迴圈裡？',
    },
    options: [
      {
        en: 'A woken thread must re-acquire the mutex, and by then the state may have changed (or the wake-up was spurious)',
        'zh-TW': '被喚醒的執行緒必須重新取得互斥鎖，那時狀態可能已改變（或只是假喚醒）',
      },
      { en: 'while is faster than if', 'zh-TW': 'while 比 if 快' },
      {
        en: '`wait` returns without holding the mutex, so the loop is needed to keep trying until the lock is taken again',
        'zh-TW': '`wait` 返回時並沒有持有互斥鎖，所以需要用迴圈一直重試，直到重新拿到這把鎖為止',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Load “Mesa with if”: C1 is woken, but C2 enters the monitor first and takes the item. With `while`, C1 re-checks, sees an empty slot and sleeps again.',
      'zh-TW':
        '載入「Mesa 搭配 if」：C1 被喚醒，但 C2 先進入 monitor（監視器）並拿走了項目。用 `while` 的話，C1 會重新檢查、發現格子是空的，再回去睡。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does pthread_cond_wait(&cv, &m) do?',
      'zh-TW': 'pthread_cond_wait(&cv, &m) 做了什麼？',
    },
    options: [
      {
        en: 'Atomically unlocks m and sleeps on cv; it re-locks m before returning',
        'zh-TW': '以不可分割的方式解開 m 並睡在 cv 上；返回前會重新鎖住 m',
      },
      {
        en: 'Only sleeps; the caller must unlock m before calling it and relock it afterwards',
        'zh-TW': '只負責睡眠；呼叫前必須自己解開 m，醒來後再自行鎖回',
      },
      { en: 'Locks m and returns', 'zh-TW': '鎖住 m 後返回' },
    ],
    answer: 0,
    explanation: {
      en: 'Releasing the mutex and sleeping must be atomic, otherwise a signal sent in between would be lost and the thread would sleep forever.',
      'zh-TW':
        '釋放互斥鎖（mutex）與睡眠必須是原子（atomic）的，否則兩者之間送出的 signal 會遺失，執行緒就會永遠睡下去。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A thread signals a condition variable on which nobody is waiting. What happens to the signal?',
      'zh-TW':
        '某個執行緒對一個沒有人在等待的條件變數（condition variable）發出 signal。這次 signal 會怎麼樣？',
    },
    options: [
      {
        en: 'It is lost: condition variables have no memory (unlike semaphores)',
        'zh-TW': '它會遺失：條件變數沒有記憶（和號誌不同）',
      },
      {
        en: 'It is remembered and wakes the next thread that waits',
        'zh-TW': '它會被記住，並喚醒下一個來等待的執行緒',
      },
      {
        en: 'It raises an error, because signal requires at least one waiter',
        'zh-TW': '產生錯誤，因為 signal 至少需要一個等待者',
      },
    ],
    answer: 0,
    explanation: {
      en: 'That is why the state is kept in a shared variable (here `count`) and tested under the mutex: the condition, not the signal, is what a waiter really relies on.',
      'zh-TW':
        '所以狀態要放在共用變數（這裡是 `count`），並在持有互斥鎖時檢查：等待者真正依靠的是條件本身，而不是 signal。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'hoare' },
    prompt: {
      en: 'Under Hoare semantics, which thread runs immediately after P signals a sleeping consumer?',
      'zh-TW': '在 Hoare 語意下，P 對睡眠中的消費者發出 signal 之後，立刻執行的是哪個執行緒？',
    },
    options: [
      {
        en: 'The woken consumer; the signaller waits until it leaves the monitor',
        'zh-TW': '被喚醒的消費者；signal 發出者要等它離開 monitor',
      },
      {
        en: 'The signaller P keeps the monitor; the consumer runs once P leaves it',
        'zh-TW': '發出訊號的 P 保有 monitor，消費者要等 P 離開後才執行',
      },
      { en: 'Any thread waiting at the entrance', 'zh-TW': '在入口等待的任何執行緒' },
    ],
    answer: 0,
    explanation: {
      en: 'Hoare’s version guarantees that the condition still holds when the woken thread runs, so `if` suffices, but it needs extra context switches and is hard to implement. Almost every real system chose Mesa semantics.',
      'zh-TW':
        'Hoare 的版本保證被喚醒的執行緒執行時條件仍然成立，所以 `if` 就夠了；但它需要額外的 context switch（內容切換），也很難實作。幾乎所有真實系統都選擇 Mesa 語意。',
    },
  },
];

export default quiz;
