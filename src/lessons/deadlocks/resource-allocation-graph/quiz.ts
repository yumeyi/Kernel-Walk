import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'deadlock' },
    prompt: {
      en: 'In a resource-allocation graph where every resource type has exactly one instance, what does a cycle mean?',
      'zh-TW':
        '在每種資源恰好只有一個實例的資源配置圖（resource-allocation graph）中，環代表什麼？',
    },
    options: [
      {
        en: 'Deadlock: the processes on the cycle are all stuck',
        'zh-TW': '死結：環上的行程全部卡住',
      },
      {
        en: 'Possibly a deadlock, depending on which process requests next',
        'zh-TW': '可能死結，取決於下一個提出請求的行程',
      },
      { en: 'No deadlock', 'zh-TW': '沒有死結' },
    ],
    answer: 0,
    explanation: {
      en: 'With a single instance each resource on the cycle can only be released by the next process on it, which is itself waiting: nobody can ever proceed.',
      'zh-TW':
        '每個資源都只有一個實例時，環上的資源只能由環上的下一個行程釋放，而那個行程自己也在等待：沒有人能前進。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'cycle-safe' },
    prompt: {
      en: 'Every cycle in the graph passes through a resource type with several instances. What can you conclude?',
      'zh-TW': '圖中的每個環都經過某種有多個實例的資源。你能得出什麼結論？',
    },
    options: [
      {
        en: 'A deadlock is possible but not certain: processes off the cycle may free instances',
        'zh-TW': '可能死結但不一定：環外的行程可能釋放資源實例',
      },
      {
        en: 'There is certainly a deadlock, because every cycle in the graph means circular wait',
        'zh-TW': '一定死結，因為圖中任何環都代表循環等待',
      },
      { en: 'There is certainly no deadlock', 'zh-TW': '一定沒有死結' },
    ],
    answer: 0,
    explanation: {
      en: 'Load the third and fourth presets: the same cycle is harmless when P3 and P4 are not waiting (they will release instances) and fatal when they are.',
      'zh-TW':
        '載入第三與第四個範例：同樣的環，當 P3 與 P4 沒有在等待時（它們會釋放實例）無害，有在等待時就致命。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A resource type has 3 instances; P1 holds 1, P2 holds 1 and P3 holds none. How many instances are free?',
      'zh-TW':
        '某資源種類有 3 個實例；P1 持有 1 個、P2 持有 1 個、P3 沒有持有。有幾個實例是空閒的？',
    },
    answer: 1,
    explanation: {
      en: 'Free instances = total − assigned = 3 − 2 = 1. In the picture the filled dots are assigned instances and the hollow ones are free.',
      'zh-TW': '空閒實例 = 總數 − 已配置 = 3 − 2 = 1。圖中實心圓點是已配置的實例，空心的是空閒的。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does a dashed arrow from a process to a resource mean, and what does a solid arrow from a resource to a process mean?',
      'zh-TW': '從行程指向資源的虛線箭頭代表什麼？從資源指向行程的實線箭頭又代表什麼？',
    },
    options: [
      {
        en: 'Dashed: the process requests the resource. Solid: an instance is assigned to the process.',
        'zh-TW': '虛線：行程請求該資源。實線：資源的一個實例已配置給行程。',
      },
      {
        en: 'Dashed: the process holds it. Solid: the process requests it.',
        'zh-TW': '虛線：行程持有它。實線：行程請求它。',
      },
      {
        en: 'Dashed: the resource is reserved for the process. Solid: the process has released it.',
        'zh-TW': '虛線：資源保留給該行程。實線：行程已經釋放它。',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Textbooks draw the request edge P → R and the assignment edge R → P. A request edge turns into an assignment edge when the request is granted.',
      'zh-TW': '教科書把請求邊畫成 P → R，配置邊畫成 R → P。請求被滿足時，請求邊就變成配置邊。',
    },
  },
];

export default quiz;
