import type { Localized } from '@/i18n/locales';

export type Group = 'arch' | 'timing' | 'deploy';
export const GROUPS: Group[] = ['arch', 'timing', 'deploy'];

export interface Item {
  id: string;
  group: Group;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  name: Localized;
  sub: Localized;
  what: Localized;
  example: Localized;
  tradeoff: Localized;
}

export const ITEMS: Item[] = [
  {
    id: 'single',
    group: 'arch',
    tone: 'muted',
    name: { en: 'Single processor (one core)', 'zh-TW': '單處理器（單 CPU 核心）' },
    sub: { en: 'one general-purpose CPU', 'zh-TW': '一顆通用 CPU' },
    what: {
      en: 'One CPU core runs one instruction stream at a time; programs only appear to run together because the OS time-shares the core.',
      'zh-TW':
        '一個 CPU 核心同一時間只執行一串指令；程式看起來同時執行，是因為作業系統用分時共用這個核心。',
    },
    example: {
      en: 'Old PCs and many microcontrollers.',
      'zh-TW': '早期的個人電腦與許多微控制器。',
    },
    tradeoff: {
      en: 'Simple and cheap, but no true parallelism.',
      'zh-TW': '簡單又便宜，但沒有真正的平行。',
    },
  },
  {
    id: 'multi',
    group: 'arch',
    tone: 'accent',
    name: { en: 'Multiprocessor / multicore (SMP)', 'zh-TW': '多處理器／多核心（SMP）' },
    sub: { en: 'several CPUs sharing one memory', 'zh-TW': '多個 CPU 共用同一份記憶體' },
    what: {
      en: 'Two or more cores share memory and I/O under one OS. Symmetric multiprocessing (SMP) lets every core run both kernel and user code.',
      'zh-TW':
        // term-ok: 共用 is a verb here
        '兩個以上的 CPU 核心在同一個作業系統下共用記憶體與 I/O。對稱多處理（SMP）讓每個 CPU 核心都能執行核心與使用者程式碼。',
    },
    example: {
      en: 'Every modern laptop, phone and server.',
      'zh-TW': '所有現代的筆電、手機與伺服器。',
    },
    tradeoff: {
      en: 'More throughput and reliability, but the OS needs locking, per-core scheduling and cache coherence.',
      'zh-TW': '吞吐量與可靠度更高，但作業系統需要鎖、每個 CPU 核心的排程與快取一致性。',
    },
  },
  {
    id: 'cluster',
    group: 'arch',
    tone: 'ok',
    name: { en: 'Clustered systems', 'zh-TW': '叢集系統' },
    sub: { en: 'several machines, one service', 'zh-TW': '多台機器，一項服務' },
    what: {
      en: 'Separate computers, each with its own OS and memory, joined by a fast network and working together — for high availability (take over on failure) or for parallel computation.',
      'zh-TW':
        '各自擁有作業系統與記憶體的獨立電腦，以高速網路相連並一起工作，目的是高可用性（故障時接手）或平行運算。',
    },
    example: {
      en: 'A database cluster; a supercomputer running MPI jobs.',
      'zh-TW': '資料庫叢集；執行 MPI 工作的超級電腦。',
    },
    tradeoff: {
      en: 'Scales out and survives machine failures, but programs must handle message passing and partial failure.',
      'zh-TW': '可橫向擴充、能承受單台機器故障，但程式必須處理訊息傳遞與部分失效。',
    },
  },
  {
    id: 'distributed',
    group: 'arch',
    tone: 'warn',
    name: { en: 'Distributed systems', 'zh-TW': '分散式系統' },
    sub: { en: 'loosely coupled computers over a network', 'zh-TW': '透過網路鬆散耦合的電腦' },
    what: {
      en: 'Machines that may be far apart cooperate over a network, each with its own clock and failures, giving users the illusion of one system.',
      'zh-TW': '可能相隔很遠的機器透過網路合作，各有自己的時鐘與故障，並讓使用者覺得像是單一系統。',
    },
    example: {
      en: 'The web, a global file store, online banking.',
      'zh-TW': '全球資訊網、全球檔案儲存、網路銀行。',
    },
    tradeoff: {
      en: 'Resource sharing and fault tolerance versus latency, no shared clock and hard consistency problems.',
      'zh-TW': '資源共享與容錯，對上延遲、沒有共用時鐘，以及困難的一致性問題。',
    },
  },
  {
    id: 'general',
    group: 'timing',
    tone: 'muted',
    name: { en: 'General-purpose (time-sharing)', 'zh-TW': '通用（分時）' },
    sub: { en: 'good average performance', 'zh-TW': '平均表現良好' },
    what: {
      en: 'Optimizes throughput, fairness and average response; no promise about any single task finishing by a given time.',
      'zh-TW': '以吞吐量、公平與平均回應為目標；不保證任何單一工作在特定時間內完成。',
    },
    example: { en: 'Desktop Linux, Windows, macOS.', 'zh-TW': '桌上型 Linux、Windows、macOS。' },
    tradeoff: {
      en: 'Good average performance for many tasks, but no deadline guarantees: a late frame or a slow keystroke is annoying, not catastrophic.',
      'zh-TW':
        '多數工作的平均表現良好，但不保證截止時間：畫面慢了一格或按鍵慢一點只是煩人，不是災難。',
    },
  },
  {
    id: 'soft',
    group: 'timing',
    tone: 'accent',
    name: { en: 'Soft real-time', 'zh-TW': '軟即時' },
    sub: {
      en: 'deadlines matter, misses degrade quality',
      'zh-TW': '重視截止時間，錯過只會降低品質',
    },
    what: {
      en: 'Critical tasks get priority and are expected to meet deadlines, but a miss only lowers the quality of service.',
      'zh-TW': '關鍵工作有優先權，預期能趕上截止時間，但錯過只會降低服務品質。',
    },
    example: {
      en: 'Video playback, audio mixing, online games.',
      'zh-TW': '影片播放、音訊混音、線上遊戲。',
    },
    tradeoff: {
      en: 'Needs priority scheduling and bounded kernel latency, but tolerates the occasional miss.',
      'zh-TW': '需要優先權排程與有上限的核心延遲，但容許偶爾錯過。',
    },
  },
  {
    id: 'hard',
    group: 'timing',
    tone: 'warn',
    name: { en: 'Hard real-time', 'zh-TW': '硬即時' },
    sub: { en: 'a missed deadline is a failure', 'zh-TW': '錯過截止時間就是故障' },
    what: {
      en: 'Every deadline must be met, so worst-case execution times are analyzed and the OS must have bounded latencies; many conveniences (unbounded virtual memory, disk waits) are avoided.',
      'zh-TW':
        '每個截止時間都必須達成，所以要分析最壞情況的執行時間，作業系統的延遲必須有上限；許多方便的功能（沒有上限的虛擬記憶體、磁碟等待）都避免使用。',
    },
    example: {
      en: 'Airbag controller, anti-lock brakes, pacemaker.',
      'zh-TW': '安全氣囊控制器、防鎖死煞車、心律調節器。',
    },
    tradeoff: {
      en: 'Predictability is bought with simplicity and lower average performance (see Real-Time CPU Scheduling).',
      'zh-TW': '可預測性是以簡單與較低的平均效能換來的（見「即時 CPU 排程」）。',
    },
  },
  {
    id: 'embedded',
    group: 'deploy',
    tone: 'muted',
    name: { en: 'Embedded systems', 'zh-TW': '嵌入式系統' },
    sub: { en: 'a computer inside a device', 'zh-TW': '裝置內部的電腦' },
    what: {
      en: 'A small computer built into a device with a fixed purpose, often with tight memory and power budgets and little or no user interface.',
      'zh-TW': '內建於特定用途裝置中的小型電腦，記憶體與電力預算通常很緊，使用者介面很少或沒有。',
    },
    example: {
      en: 'Thermostat, car engine controller, router.',
      'zh-TW': '溫控器、汽車引擎控制器、路由器。',
    },
    tradeoff: {
      en: 'Cheap, low-power and predictable, but with very little memory and hard to update. Often a tiny real-time kernel or no OS at all (embedded Linux on bigger devices).',
      'zh-TW':
        '便宜、省電、行為可預測，但記憶體極少、難以更新。常只執行很小的即時核心，甚至沒有作業系統（較大的裝置用嵌入式 Linux）。',
    },
  },
  {
    id: 'mobile',
    group: 'deploy',
    tone: 'accent',
    name: { en: 'Mobile systems', 'zh-TW': '行動系統' },
    sub: { en: 'phones and tablets', 'zh-TW': '手機與平板' },
    what: {
      en: 'Handheld devices with touchscreens, sensors and radios; battery life, thermal limits and app sandboxing shape the OS.',
      'zh-TW':
        '有觸控螢幕、感測器與無線電的手持裝置；電池壽命、散熱限制與應用程式沙箱塑造了作業系統。',
    },
    example: { en: 'Android (Linux kernel), iOS.', 'zh-TW': 'Android（Linux 核心）、iOS。' },
    tradeoff: {
      en: 'Long battery life and apps isolated from one another, at the cost of aggressive power management that limits background work.',
      'zh-TW': '換來電池續航與應用程式彼此隔離，代價是積極的電源管理會限制背景工作。',
    },
  },
  {
    id: 'client-server',
    group: 'deploy',
    tone: 'ok',
    name: { en: 'Client–server', 'zh-TW': '主從式（client–server）' },
    sub: { en: 'servers provide, clients request', 'zh-TW': '伺服器提供、用戶端請求' },
    what: {
      en: 'Server machines answer requests from many clients: compute servers run work, file servers store data.',
      'zh-TW': '伺服器機器回應許多用戶端的要求：運算伺服器執行工作、檔案伺服器儲存資料。',
    },
    example: {
      en: 'A web server and browsers; an NFS file server.',
      'zh-TW': '網站伺服器與瀏覽器；NFS 檔案伺服器。',
    },
    tradeoff: {
      en: 'Central control and easy management, but the server is a bottleneck and a single point of failure.',
      'zh-TW': '集中控管、容易管理，但伺服器是瓶頸，也是單點失效處。',
    },
  },
  {
    id: 'p2p',
    group: 'deploy',
    tone: 'warn',
    name: { en: 'Peer-to-peer', 'zh-TW': '對等式（P2P）' },
    sub: { en: 'every node is both client and server', 'zh-TW': '每個節點同時是用戶端與伺服器' },
    what: {
      en: 'No server holds the data: nodes share load and find each other through discovery (a distributed hash table, or a central index such as a tracker in hybrid designs).',
      'zh-TW':
        '沒有伺服器持有資料：節點分擔負載，並透過探索機制（分散式雜湊表，或混合式設計中的中央索引，例如 tracker）彼此找到。',
    },
    example: { en: 'BitTorrent, some blockchains.', 'zh-TW': 'BitTorrent、部分區塊鏈。' },
    tradeoff: {
      en: 'Scales with the number of users and has no single point of failure in its pure form, but is harder to secure and coordinate.',
      'zh-TW': '隨使用者數量擴充、純粹形式下沒有單點失效，但更難保護與協調。',
    },
  },
  {
    id: 'cloud',
    group: 'deploy',
    tone: 'accent',
    name: { en: 'Cloud computing', 'zh-TW': '雲端運算' },
    sub: { en: 'rent resources on demand', 'zh-TW': '依需求租用資源' },
    what: {
      en: 'Computing, storage and applications delivered as a service over the Internet, usually on virtualized hardware in large data centers (infrastructure, platform or software as a service).',
      'zh-TW':
        '運算、儲存與應用程式以服務的形式透過網際網路提供，通常執行在大型資料中心的虛擬化硬體上（基礎設施、平台或軟體即服務）。',
    },
    example: {
      en: 'A virtual machine or container you start for an hour; object storage.',
      'zh-TW': '你啟動一小時的虛擬機器或容器；物件儲存。',
    },
    tradeoff: {
      en: 'Elastic capacity and pay-per-use, in exchange for dependence on a provider and network latency.',
      'zh-TW': '彈性的容量與用多少付多少，代價是依賴供應商與網路延遲。',
    },
  },
];

export const TOURS: { id: string; question: Localized; group: Group; select: string }[] = [
  {
    id: 'airbag',
    question: {
      en: 'An airbag must inflate within milliseconds of an impact — what kind of system?',
      'zh-TW': '安全氣囊必須在碰撞後數毫秒內充氣，需要什麼樣的系統？',
    },
    group: 'timing',
    select: 'hard',
  },
  {
    id: 'video',
    question: {
      en: 'A streaming player should show 60 frames a second, but dropping one now and then is fine.',
      'zh-TW': '串流播放器每秒應顯示 60 格，但偶爾掉一格沒關係。',
    },
    group: 'timing',
    select: 'soft',
  },
  {
    id: 'search',
    question: {
      en: 'Racks of machines in one data center, linked by a fast network, share a search index too big for any one of them and keep serving when one fails.',
      'zh-TW':
        '同一個機房裡以高速網路相連的一群機器，共同承載一台放不下的搜尋索引，其中一台故障時仍繼續服務。',
    },
    group: 'arch',
    select: 'cluster',
  },
  {
    id: 'startup',
    question: {
      en: 'A start-up whose traffic jumps tenfold on launch day and then drops again.',
      'zh-TW': '一家新創公司的流量在上線日暴增十倍，之後又下降。',
    },
    group: 'deploy',
    select: 'cloud',
  },
  {
    id: 'thermostat',
    question: {
      en: 'A smart thermostat with a few MB of memory and a coin-cell battery.',
      'zh-TW': '只有幾 MB 記憶體、靠鈕扣電池運作的智慧溫控器。',
    },
    group: 'deploy',
    select: 'embedded',
  },
  {
    id: 'share',
    question: {
      en: 'Millions of users share files and nobody wants to run a central server.',
      'zh-TW': '數百萬名使用者共享檔案，而且沒有人想營運中央伺服器。',
    },
    group: 'deploy',
    select: 'p2p',
  },
];
