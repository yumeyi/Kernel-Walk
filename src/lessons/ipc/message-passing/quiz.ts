import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'rendezvous', addr: 'direct', bs: 'yes', br: 'yes', cap: '0' },
    prompt: {
      en: 'Blocking send and blocking receive on a link of capacity zero is called…',
      'zh-TW': '在容量為零的連結上，阻塞式 send 加阻塞式 receive 稱為……',
    },
    options: [
      { en: 'A rendezvous', 'zh-TW': '會合' },
      { en: 'A race condition', 'zh-TW': '競爭條件' },
      { en: 'Unbounded buffering', 'zh-TW': '無限容量緩衝' },
      { en: 'Indirect communication', 'zh-TW': '間接通訊' },
    ],
    answer: 0,
    explanation: {
      en: 'This is a rendezvous: neither side can proceed until the other arrives, so a successful send and receive happen at the same moment.',
      'zh-TW':
        '這稱為會合（rendezvous）：任何一邊都要等另一邊到達才能繼續，所以成功的 send 與 receive 在同一刻發生。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'nonblocking', addr: 'direct', bs: 'no', br: 'no', cap: '2' },
    prompt: {
      en: 'What happens when a non-blocking send finds the buffer full?',
      'zh-TW': '非阻塞式 send 發現緩衝區（buffer）已滿時會怎樣？',
    },
    options: [
      {
        en: 'It returns an error (EAGAIN) at once; the message is not sent',
        'zh-TW': '立刻回傳錯誤（EAGAIN），訊息沒有送出',
      },
      { en: 'It blocks until there is room', 'zh-TW': '它阻塞到有空間為止' },
      {
        en: 'The oldest message is dropped to make room, and the call succeeds',
        'zh-TW': '最舊的訊息會被丟掉以騰出空間，呼叫照樣成功',
      },
      { en: 'The buffer grows automatically', 'zh-TW': '緩衝區自動成長' },
    ],
    answer: 0,
    explanation: {
      en: 'Non-blocking calls trade waiting for error handling: the program decides what to do — retry, drop or do something else.',
      'zh-TW':
        '非阻塞（non-blocking）呼叫以錯誤處理換取不必等待：由程式決定要做什麼，重試、放棄或做別的事。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'mailbox', addr: 'indirect', bs: 'yes', br: 'yes', cap: 'unbounded' },
    prompt: {
      en: 'What is the main advantage of indirect communication through a mailbox?',
      'zh-TW': '透過信箱做間接通訊的主要好處是什麼？',
    },
    options: [
      {
        en: 'Senders and receivers do not need to know each other; several processes can share one mailbox',
        'zh-TW': '寄送者與接收者不需要認識彼此；多個行程可以共用一個信箱',
      },
      {
        en: 'It is faster, because the kernel copies each message only once instead of twice',
        'zh-TW': '比較快，因為核心只需要複製每則訊息一次，而不是兩次',
      },
      { en: 'It needs no kernel', 'zh-TW': '它不需要核心' },
      { en: 'Messages are never copied', 'zh-TW': '訊息永遠不會被複製' },
    ],
    answer: 0,
    explanation: {
      en: 'The mailbox (port, queue) is an object with its own lifetime; it decouples the parties, which suits servers handling many clients.',
      'zh-TW': '信箱（port、佇列）是有自己生命期的物件；它讓雙方解耦，適合服務許多用戶端的伺服器。',
    },
  },
];

export default quiz;
