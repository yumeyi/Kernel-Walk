import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which combinations of threads may be inside the shared data at the same time?',
      'zh-TW': '哪些組合的執行緒可以同時位於共享資料之中？',
    },
    options: [
      {
        en: 'Any number of readers, or exactly one writer — never both',
        'zh-TW': '任意數量的讀者，或恰好一個寫者；不能兩者同時',
      },
      {
        en: 'Several readers and one writer, as long as the writer only appends',
        'zh-TW': '多個讀者加一個寫者，只要寫者只做附加寫入',
      },
      { en: 'Only one thread of any kind', 'zh-TW': '任何種類都只能有一個執行緒' },
    ],
    answer: 0,
    explanation: {
      en: 'Reads do not change the data, so readers can share it; a writer needs exclusive access. Allowing many readers is the whole point: a plain mutex would serialize them needlessly.',
      'zh-TW':
        '讀取不會改變資料，所以讀者之間可以共用；寫者需要獨占。允許多個讀者並行（concurrency）正是重點：普通的互斥鎖（mutex）會無謂地讓讀者排隊。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'With readers-preference and three readers, what is the largest number of readers that can still get in after the writer has started to wait?',
      'zh-TW': '讀者優先、有三個讀者時，在寫者已經開始等待之後，最多還有幾個讀者能進入？',
    },
    answer: 2,
    explanation: {
      en: 'The writer waits on w, which the first reader holds on behalf of all readers. Every further reader only increments readcount and walks in: the two readers that arrive after the writer overtake it. The Verifier tab confirms 2 over all schedules.',
      'zh-TW':
        '寫者等待的是 w，而它被第一個讀者代表所有讀者持有。之後的每個讀者只要把 readcount 加一就直接進去：寫者之後到達的兩個讀者都超越了它。「驗證器」頁籤在所有排程下都確認最大值為 2。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In the readers-preference solution, what is the role of readcount?',
      'zh-TW': '讀者優先的解法中，readcount 的作用是什麼？',
    },
    options: [
      {
        en: 'The first reader in locks out writers and the last reader out lets them in again',
        'zh-TW': '第一個進入的讀者把寫者擋在外面，最後一個離開的讀者再讓寫者進來',
      },
      {
        en: 'It limits the number of readers to one at a time',
        'zh-TW': '它限制同一時間只有一個讀者',
      },
      {
        en: 'Writers poll it and enter as soon as it reaches zero, without taking any semaphore',
        'zh-TW': '寫者會輪詢它，一旦變成零就直接進入，不需取得任何號誌',
      },
    ],
    answer: 0,
    explanation: {
      en: 'readcount, protected by its own mutex, is what lets a group of readers share one hold on w.',
      'zh-TW': 'readcount（由自己的 mutex 保護）讓一群讀者共同持有 w 一次。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Writers-preference stops writers from starving. What is the price?',
      'zh-TW': '寫者優先解決了寫者飢餓（starvation）。代價是什麼？',
    },
    options: [
      {
        en: 'Readers may starve if writers keep arriving, and the code is more complex',
        'zh-TW': '如果寫者持續到達，讀者可能飢餓，而且程式碼更複雜',
      },
      { en: 'Writers can write while readers are reading', 'zh-TW': '寫者可以在讀者讀取時寫入' },
      {
        en: 'Readers must now wait for each other, so only one reader at a time can read',
        'zh-TW': '讀者之間也必須互相等待，一次只能有一個讀者讀取',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Any fixed preference lets the favored side starve the other. A fair lock queues requests in arrival order, at some cost in concurrency.',
      'zh-TW':
        '任何固定的偏好都可能讓被偏袒的一方使另一方飢餓。公平鎖依到達順序排隊，代價是並行度較低。',
    },
  },
];

export default quiz;
