import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'A process with 4 threads calls fork() from one of them (POSIX). How many threads does the child have?',
      'zh-TW':
        '一個有 4 個執行緒的行程，從其中一個呼叫 fork()（POSIX）。子行程（child process）有幾個執行緒？',
    },
    options: [
      { en: '1 — only the calling thread', 'zh-TW': '1 個，只有呼叫者那個執行緒' },
      { en: '4 — all threads are copied', 'zh-TW': '4 個，所有執行緒都被複製' },
      {
        en: '0 — the child has none until it calls pthread_create',
        'zh-TW': '0 個，要等它呼叫 pthread_create 才有',
      },
      { en: '3 — every thread except the caller', 'zh-TW': '3 個，除了呼叫者以外的每一個' },
    ],
    answer: 0,
    explanation: {
      en: 'The child’s memory is a full copy, including locks that other (now absent) threads held, which is why a multithreaded program should call exec right after fork.',
      'zh-TW':
        '子行程的記憶體是完整的副本，包括其他（現在不存在的）執行緒所持有的鎖，所以多執行緒（multithreading）程式應該在 fork 之後立刻呼叫 exec。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is asynchronous cancellation dangerous?',
      'zh-TW': '為什麼非同步（asynchronous）取消（cancellation）很危險？',
    },
    options: [
      {
        en: 'The target can die anywhere: holding a lock, or halfway through a paired update',
        'zh-TW': '目標可能在任何地方死掉：持有鎖時，或成對的更新只做了一半',
      },
      {
        en: 'It is slower, because the target must reach a cancellation point before it stops',
        'zh-TW': '它比較慢，因為目標執行緒必須先執行到取消點才會停下來',
      },
      { en: 'It cannot cancel a thread that is running', 'zh-TW': '它無法取消正在執行的執行緒' },
      { en: 'It cancels all threads of the process', 'zh-TW': '它會取消行程中的所有執行緒' },
    ],
    answer: 0,
    explanation: {
      en: 'Deferred cancellation only acts at cancellation points such as pthread_testcancel(), where the thread can be in a consistent state and run cleanup handlers.',
      'zh-TW':
        '延遲取消只在 pthread_testcancel() 這類取消點才生效，此時執行緒可以處於一致的狀態並執行清理處理常式。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'kill(getpid(), SIGUSR1) is called in a process whose threads all block SIGUSR1 except one. Which thread runs the handler?',
      'zh-TW':
        '在一個行程中呼叫 kill(getpid(), SIGUSR1)，該行程的執行緒除了一個之外都阻擋 SIGUSR1。哪個執行緒會執行處理常式？',
    },
    options: [
      { en: 'The one thread that does not block it', 'zh-TW': '那個沒有阻擋它的執行緒' },
      { en: 'Always the main thread', 'zh-TW': '永遠是 main 執行緒' },
      {
        en: 'Every thread, one after another, starting with the main thread',
        'zh-TW': '每個執行緒依序執行一次，從主執行緒開始',
      },
      { en: 'None: the signal is lost', 'zh-TW': '沒有任何執行緒：訊號遺失' },
    ],
    answer: 0,
    explanation: {
      en: 'A process-directed signal is delivered to an arbitrary thread that has it unblocked. A thread-directed signal (pthread_kill) goes to the named thread and stays pending if it is blocked there.',
      'zh-TW':
        '送給行程的訊號會遞送給任意一個沒有阻擋它的執行緒；送給執行緒的訊號（pthread_kill）則交給指定的執行緒，如果那裡阻擋了，就保持待處理。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does thread-local storage give each thread?',
      'zh-TW': '執行緒區域儲存（thread-local storage）給每個執行緒什麼？',
    },
    options: [
      {
        en: 'Its own copy of a variable, reached by name only from that thread — errno is the classic example',
        'zh-TW': '一份自己的變數副本，用名稱只會存取到自己那一份，errno 是經典的例子',
      },
      {
        en: 'A shared variable that each thread may access without locks, because the hardware serializes it',
        'zh-TW': '每個執行緒都能不加鎖存取的共用變數，因為硬體會把存取序列化',
      },
      { en: 'Protection against deadlock', 'zh-TW': '防止死結的保護' },
      { en: 'A separate address space', 'zh-TW': '獨立的位址空間' },
    ],
    answer: 0,
    explanation: {
      en: 'It is not a separate address space — other threads can still reach the data through a pointer — but each thread names its own copy.',
      'zh-TW':
        '它不是獨立的位址空間（其他執行緒仍可透過指標存取），只是每個執行緒用名稱存取到的是自己的副本。',
    },
  },
];

export default quiz;
