import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What does accept() return on a TCP server?',
      'zh-TW': 'TCP 伺服器上的 accept() 回傳什麼？',
    },
    options: [
      {
        en: 'A new descriptor for this one connection; the listening socket keeps accepting others',
        'zh-TW': '代表這條連線的新描述子；監聽 socket 仍繼續接受其他連線',
      },
      {
        en: 'The same listening descriptor, now bound to this client until it disconnects',
        'zh-TW': '同一個監聽描述子，現在綁定這個用戶端，直到它斷線',
      },
      { en: 'The client’s IP address only', 'zh-TW': '只有用戶端的 IP 位址' },
      { en: 'Nothing; it only waits', 'zh-TW': '什麼都沒有；它只是等待' },
    ],
    answer: 0,
    explanation: {
      en: 'One listening socket, one connected socket per client. That is how a single port serves many clients.',
      'zh-TW':
        '一個監聽 socket（通訊端），每個用戶端一個已連線的 socket。這就是單一個埠能服務許多用戶端的方式。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A client sends 100 bytes and then 50 bytes over a TCP connection. One read(buf, 1024) on the server returns 150 bytes. Why is that legal?',
      'zh-TW':
        '用戶端在 TCP 連線上先送 100 位元組，再送 50 位元組。伺服器的一次 read(buf, 1024) 回傳了 150 位元組。為什麼這是合法的？',
    },
    options: [
      {
        en: 'TCP is a byte stream with no message boundaries; the application must frame its messages',
        'zh-TW': 'TCP 是沒有訊息邊界的位元組串流；應用程式必須自己切分訊息',
      },
      { en: 'It is a bug in the kernel', 'zh-TW': '這是核心的錯誤' },
      { en: 'UDP merged them', 'zh-TW': 'UDP 把它們合併了' },
      {
        en: 'The kernel combined them because Nagle’s algorithm merges every pair of small writes',
        'zh-TW': '核心合併了它們，因為 Nagle 演算法會把每兩次小寫入合併',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Conversely, one write can arrive as several reads. Protocols add length prefixes or delimiters (HTTP headers, newlines). UDP datagrams keep their boundaries.',
      'zh-TW':
        '反過來，一次 write 也可能分成好幾次 read 才收完。協定會加上長度前綴或分隔符號（HTTP 標頭、換行字元）。UDP 的資料報則保留邊界。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which is true of UDP compared with TCP?',
      'zh-TW': '和 TCP 相比，下列關於 UDP 的哪一項是對的？',
    },
    options: [
      {
        en: 'No connection setup and no delivery guarantee: datagrams may be lost or reordered',
        'zh-TW': '不需建立連線，也不保證送達：資料報可能遺失或亂序',
      },
      {
        en: 'It guarantees in-order delivery but not that every datagram arrives',
        'zh-TW': '保證依序送達，但不保證每個資料報都會到',
      },
      { en: 'It requires listen() and accept()', 'zh-TW': '它需要 listen() 與 accept()' },
      { en: 'It is always slower', 'zh-TW': '它一定比較慢' },
    ],
    answer: 0,
    explanation: {
      en: 'UDP trades reliability for lower latency and overhead; applications add whatever they need on top.',
      'zh-TW':
        'UDP 用可靠度換取較低的延遲與 overhead（額外負擔）；應用程式再自行在上面加上需要的功能。',
    },
  },
];

export default quiz;
