import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which architecture has an obvious single point of failure?',
      'zh-TW': '哪一種架構有明顯的單點故障？',
    },
    options: [
      { en: 'Client–server with one server', 'zh-TW': '只有一台伺服器的主從式架構' },
      { en: 'Peer-to-peer with replication', 'zh-TW': '有複製的對等式架構' },
      { en: 'A symmetric cluster of three nodes', 'zh-TW': '三個節點的對稱叢集' },
      { en: 'An asymmetric cluster with a standby', 'zh-TW': '具有一台備援節點的非對稱叢集' },
    ],
    answer: 0,
    explanation: {
      en: 'If the one server fails, every client loses the service, and nothing can take over. Replication or a standby is what removes the single point of failure — try “Fail” on each architecture.',
      'zh-TW':
        '唯一的伺服器失效時，所有用戶端都失去服務，也沒有東西能接手。複製或備援才能消除單點故障——請在每種架構上試試「使失效」。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does a standby node wait for several missed heartbeats before taking over?',
      'zh-TW': '為什麼備援節點要錯過好幾次心跳之後才接手？',
    },
    options: [
      {
        en: 'One lost message may be a glitch, and a false takeover would leave two active nodes',
        'zh-TW': '一則訊息遺失可能只是偶發，誤判接手會造成兩個同時運作的節點',
      },
      {
        en: 'Each heartbeat is only checked once per round, so a failure cannot be seen any sooner',
        'zh-TW': '每一輪只檢查一次心跳，所以不可能更早察覺失效，只能等好幾輪',
      },
      { en: 'It cannot detect failures', 'zh-TW': '它偵測不到失效' },
      {
        en: 'Waiting lets the failed node finish its writes',
        'zh-TW': '等待能讓失效的節點寫完資料',
      },
    ],
    answer: 0,
    explanation: {
      en: 'This is the failure-detection trade-off: a longer wait means fewer false alarms but a longer outage. A false failover (“split brain”) can corrupt data, which is why clusters add fencing.',
      'zh-TW':
        '這是失效偵測的取捨：等得越久，誤判越少，但中斷也越久。錯誤的 failover（故障轉移，即「腦裂」，split brain）可能毀損資料，所以叢集（cluster）才會加上 fencing。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main advantage of a symmetric cluster over an asymmetric one?',
      'zh-TW': '對稱叢集相對於非對稱叢集的主要優點是什麼？',
    },
    options: [
      {
        en: 'All nodes do useful work, and the service degrades gradually instead of stopping',
        'zh-TW': '所有節點都做有用的工作，而且服務是逐步降級而不是停擺',
      },
      {
        en: 'Requests need no coordination, because every node keeps its own private copy of the data',
        'zh-TW': '請求不需要任何協調，因為每個節點都保有自己的一份私有資料副本',
      },
      { en: 'It cannot fail', 'zh-TW': '它不會失效' },
      { en: 'It uses fewer machines', 'zh-TW': '它用的機器比較少' },
    ],
    answer: 0,
    explanation: {
      en: 'In an asymmetric cluster the standby sits idle. In a symmetric one it costs software complexity (spreading load and state), but nothing is wasted.',
      'zh-TW':
        '在非對稱叢集中，備援閒置著。對稱叢集則要付出軟體上的複雜度（分散負載與狀態），但沒有任何浪費。',
    },
  },
];

export default quiz;
