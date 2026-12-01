import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What is the difference between a deadlock and a livelock?',
      'zh-TW': '死結（deadlock）與活結（livelock）有什麼差別？',
    },
    options: [
      {
        en: 'Deadlocked threads are blocked; livelocked threads keep running but make no progress',
        'zh-TW': '死結的執行緒被阻塞；活結的執行緒一直執行卻沒有進展',
      },
      {
        en: 'A livelock is a deadlock that the OS has detected and is now resolving by retrying',
        'zh-TW': '活結是作業系統偵測到、正在以重試方式解除的死結',
      },
      {
        en: 'A deadlock uses CPU time, a livelock does not',
        'zh-TW': '死結會用掉 CPU 時間，活結不會',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The CPU stays busy in a livelock, so it is easy to mistake for “working hard”. The two threads in the simulator execute instructions all the time, yet the same four ticks repeat.',
      'zh-TW':
        '活結時 CPU 一直很忙，很容易被誤認為「很努力在工作」。模擬器中的兩個執行緒一直在執行指令，卻只是重複同樣的四個 tick。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does a random back-off time resolve the livelock?',
      'zh-TW': '為什麼隨機的退避時間能解決活結？',
    },
    options: [
      {
        en: 'The threads stop acting in lock step, so one gets both locks while the other waits',
        'zh-TW': '兩個執行緒不再同步行動，其中一個能在另一個等待時拿到兩把鎖',
      },
      {
        en: 'A random delay makes each thread hold its first lock longer, so the other gives up first',
        'zh-TW': '隨機延遲讓每個執行緒持有第一把鎖更久，另一方就會先放棄',
      },
      { en: 'It removes the second lock', 'zh-TW': '它拿掉了第二把鎖' },
    ],
    answer: 0,
    explanation: {
      en: 'The back-off livelock needs symmetry (identical threads with identical timing). Anything that breaks it works: random delays (as in Ethernet’s exponential back-off), different back-off times, priorities or thread ids (the asymmetric mode uses different back-off times), or a lock order.',
      'zh-TW':
        '互相退避的活結需要對稱性（相同的執行緒、相同的時序）。任何能打破它的辦法都有效：隨機延遲（例如乙太網路的指數退避）、不同的退避時間、優先權或執行緒編號（不對稱模式用的是不同的退避時間），或鎖的順序。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'With a fixed back-off of 1 tick, how many ticks long is the repeating cycle in the simulator (take first lock, try second, give way, back off)?',
      'zh-TW':
        '固定退避 1 個 tick 時，模擬器中重複的循環有多少個 tick（取第一把鎖、嘗試第二把、讓路、退避）？',
    },
    answer: 4,
    explanation: {
      en: 'Four ticks: start → try → release → back-off, then the identical situation again.',
      'zh-TW': '四個 tick：取鎖 → 嘗試 → 讓路 → 退避，然後又回到完全相同的情況。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which real-world mechanism uses randomized exponential back-off to avoid this kind of repeated collision?',
      'zh-TW': '哪個真實世界的機制使用隨機的指數退避，來避免這種一再碰撞？',
    },
    options: [
      {
        en: 'Ethernet (CSMA/CD) and Wi-Fi after a collision',
        'zh-TW': '乙太網路（CSMA/CD）與 Wi-Fi 在碰撞之後',
      },
      { en: 'The page-replacement clock algorithm', 'zh-TW': 'page replacement 的 clock 演算法' },
      {
        en: 'Round-robin scheduling with a fixed time quantum',
        'zh-TW': '固定時間配額的循環排程',
      },
    ],
    answer: 0,
    explanation: {
      en: 'After a collision each station waits a random time chosen from a range that doubles with every further collision. Lock libraries use the same idea in spin-lock back-off and in optimistic retry loops.',
      'zh-TW':
        '碰撞之後，每個站台會從一個範圍中隨機選一段時間等待，每多碰撞一次，範圍就加倍。鎖的函式庫（library）在自旋鎖（spinlock）退避與樂觀重試迴圈中也使用同樣的想法。',
    },
  },
];

export default quiz;
