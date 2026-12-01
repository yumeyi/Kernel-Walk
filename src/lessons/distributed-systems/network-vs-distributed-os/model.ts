import type { Localized } from '@/i18n/locales';

export type Group = 'network' | 'distributed';
export const GROUPS: Group[] = ['network', 'distributed'];

export interface Item {
  id: string;
  group: Group;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  name: Localized;
  sub: Localized;
  a: Localized;
  b: Localized;
  c: Localized;
}

/** Fields — network: what it does / example / what the user must know. distributed: what it is / how it works / where you meet it. */
export const ITEMS: Item[] = [
  // ----------------------------------------------------------- network
  {
    id: 'idea',
    group: 'network',
    tone: 'accent',
    name: { en: 'The idea', 'zh-TW': '基本概念' },
    sub: { en: 'many machines, each visible', 'zh-TW': '許多機器，每台都看得見' },
    a: {
      en: 'A network operating system lets users reach resources on other computers, but each computer runs its own OS and the user knows which machine is which. The network is a set of services layered on independent systems.',
      'zh-TW':
        '網路作業系統讓使用者存取其他電腦上的資源，但每台電腦各自執行自己的作業系統，使用者知道哪台是哪台。網路是疊在獨立系統上的一組服務。',
    },
    b: {
      en: 'Nearly every general-purpose OS today: you ssh to a named host, copy a file between two named hosts.',
      'zh-TW':
        '今天幾乎所有的通用作業系統：你 ssh 到某台有名字的主機，在兩台有名字的主機之間複製檔案。',
    },
    c: {
      en: 'The machine names, where the files live, and what each machine can do.',
      'zh-TW': '機器的名稱、檔案放在哪裡，以及每台機器能做什麼。',
    },
  },
  {
    id: 'login',
    group: 'network',
    tone: 'ok',
    name: { en: 'Remote login', 'zh-TW': '遠端登入' },
    sub: { en: 'work on another machine', 'zh-TW': '在另一台機器上工作' },
    a: {
      en: 'A client program on your machine opens a session on a remote machine and relays keystrokes and screen output. The commands run *there*.',
      'zh-TW':
        '你機器上的用戶端程式在遠端機器上開啟一個 session，並轉送按鍵與畫面輸出。命令是在*那裡*執行的。',
    },
    b: {
      en: '`ssh host` (earlier: telnet, rlogin); remote desktop protocols.',
      'zh-TW': '`ssh host`（較早是 telnet、rlogin）；遠端桌面協定。',
    },
    c: {
      en: 'The host name, and that you now have a second account, environment and file system there.',
      'zh-TW': '主機名稱，以及你在那裡有另一個帳號、環境與檔案系統。',
    },
  },
  {
    id: 'transfer',
    group: 'network',
    tone: 'ok',
    name: { en: 'Remote file transfer', 'zh-TW': '遠端檔案傳輸' },
    sub: { en: 'copy a whole file', 'zh-TW': '複製整個檔案' },
    a: {
      en: 'Explicitly copy a file from one machine to another; afterwards there are two independent copies.',
      'zh-TW': '明確地把檔案從一台機器複製到另一台；之後有兩份各自獨立的副本。',
    },
    b: {
      en: '`scp`, `sftp`, `rsync`, FTP, HTTP downloads.',
      'zh-TW': '`scp`、`sftp`、`rsync`、FTP、HTTP 下載。',
    },
    c: {
      en: 'Where the file is, that you must copy it, and that the copies can drift apart.',
      'zh-TW': '檔案在哪裡、必須自己複製，以及副本之間可能漸漸不一致。',
    },
  },
  {
    id: 'netfs',
    group: 'network',
    tone: 'warn',
    name: { en: 'Mounted remote file systems', 'zh-TW': '掛載的遠端檔案系統' },
    sub: { en: 'a step toward transparency', 'zh-TW': '朝透明性邁出一步' },
    a: {
      en: 'A directory on a server is mounted into the local tree. Programs open files in it like local ones; the OS turns the operations into network messages.',
      'zh-TW':
        '伺服器上的某個目錄被掛載到本機的樹中。程式像開啟本機檔案一樣開啟其中的檔案；作業系統把操作轉成網路訊息。',
    },
    b: {
      en: 'NFS on UNIX/Linux, SMB/CIFS on Windows (see the distributed file system lesson).',
      'zh-TW': 'UNIX／Linux 上的 NFS、Windows 上的 SMB/CIFS（見分散式檔案系統那一課）。',
    },
    c: {
      en: 'Someone had to mount it and the path still names the server’s share; failures and slowness show through.',
      'zh-TW': '必須有人掛載它，路徑仍然指名伺服器的共享；失效與速度慢都會透出來。',
    },
  },
  // ------------------------------------------------------- distributed
  {
    id: 'transparency',
    group: 'distributed',
    tone: 'accent',
    name: { en: 'Transparency', 'zh-TW': '透明性' },
    sub: { en: 'the machines disappear', 'zh-TW': '機器消失不見' },
    a: {
      en: 'A distributed operating system makes a collection of machines look like one: users and programs do not need to know where a resource is, whether it has moved, or how many copies exist.',
      'zh-TW':
        '分散式作業系統讓一群機器看起來像一台：使用者與程式不需要知道資源在哪裡、有沒有搬動，或有幾份副本。',
    },
    b: {
      en: 'Forms of transparency: *location* (names do not say where), *migration* (resources can move without renaming), *replication* (copies hidden), *concurrency* (shared use looks exclusive), *failure* (a crash is masked).',
      'zh-TW':
        '透明性的種類：*位置*（名稱不透露在哪裡）、*遷移*（資源可以搬動而不用改名）、*複製*（副本被隱藏）、*並行*（共用時看起來像獨占）、*失效*（當機被遮蔽）。',
    },
    c: {
      en: 'Full transparency is hard and sometimes harmful: network delay and partial failure cannot be hidden entirely, so systems choose which transparencies to offer.',
      'zh-TW':
        '完全的透明性很難，有時還有害：網路延遲與部分失效無法完全隱藏，所以系統要選擇提供哪些透明性。',
    },
  },
  {
    id: 'data',
    group: 'distributed',
    tone: 'ok',
    name: { en: 'Data migration', 'zh-TW': '資料遷移' },
    sub: { en: 'bring the data to the computation', 'zh-TW': '把資料帶到運算那裡' },
    a: {
      en: 'To use remote data, move it: copy the whole file to the local machine, or only the parts that are needed.',
      'zh-TW': '要使用遠端的資料，就把它搬過來：把整個檔案複製到本機，或只複製需要的部分。',
    },
    b: {
      en: 'A file system chooses between whole-file transfer (AFS) and block-by-block access (NFS); a database fetches only the rows a query needs.',
      'zh-TW': '檔案系統在整檔傳輸（AFS）與逐區塊存取（NFS）之間選擇；資料庫只取查詢需要的資料列。',
    },
    c: {
      en: 'Cheap when the data is small relative to the work, expensive when a huge file is needed for one small answer.',
      'zh-TW': '資料相對於工作很小時很划算；為了一個小答案而需要整個巨大檔案時就很昂貴。',
    },
  },
  {
    id: 'computation',
    group: 'distributed',
    tone: 'ok',
    name: { en: 'Computation migration', 'zh-TW': '運算遷移' },
    sub: { en: 'send the request to the data', 'zh-TW': '把要求送到資料那裡' },
    a: {
      en: 'To use remote data, move the *computation*: ask the machine that holds the data to run the operation and return only the result.',
      'zh-TW': '要使用遠端資料，就搬*運算*：請持有資料的那台機器執行操作，只回傳結果。',
    },
    b: {
      en: 'Remote procedure calls (see the IPC chapter), SQL queries executed by the database server, MapReduce-style jobs that run where the data blocks are.',
      'zh-TW':
        '遠端程序呼叫（見行程間通訊那一章）、由資料庫伺服器執行的 SQL 查詢、在資料區塊所在處執行的 MapReduce 類工作。',
    },
    c: {
      en: 'The machine that holds the data must spend its own CPU on every request, and the operation must be one that machine offers. It pays off only when the result is much smaller than the data — the reason a database runs the query instead of shipping tables to the client — not when the result is large or the work needs data from several places.',
      'zh-TW':
        '持有資料的機器必須為每個要求花自己的 CPU，而且只能執行那台機器提供的操作。只有在結果遠小於資料時才划算——這就是資料庫在伺服器端執行查詢、而不把整張表送到用戶端的原因；結果很大，或工作需要好幾處的資料時就不划算。',
    },
  },
  {
    id: 'process',
    group: 'distributed',
    tone: 'warn',
    name: { en: 'Process migration', 'zh-TW': '行程遷移' },
    sub: { en: 'move a running program', 'zh-TW': '搬移執行中的程式' },
    a: {
      en: 'Move (part of) a running process to another machine: freeze it, transfer its address space and kernel state, and resume. Reasons: balance load, speed up by parallelism, use special hardware or software, be near the data.',
      'zh-TW':
        '把（部分）執行中的行程搬到另一台機器：凍結它、傳送它的位址空間與核心狀態，再繼續執行。原因包括：平衡負載、以平行化加速、使用特殊的硬體或軟體、靠近資料。',
    },
    b: {
      en: 'Research systems such as Sprite and MOSIX migrated processes. The hard part is *residual dependencies*: open files, sockets, pids and signals tied to the old machine.',
      'zh-TW':
        'Sprite 與 MOSIX 這類研究系統會遷移行程。困難的部分是*殘留的相依性*：綁在舊機器上的開啟檔案、socket（通訊端）、行程編號與訊號。',
    },
    c: {
      en: 'Rare in practice for ordinary processes; it survives in virtual-machine live migration, which moves a whole OS image and avoids those dependencies.',
      'zh-TW':
        '對一般行程而言實務上很少見；它以虛擬機器的即時遷移延續下來，後者搬移的是整個作業系統映像，避開了這些相依性。',
    },
  },
  {
    id: 'reality',
    group: 'distributed',
    tone: 'muted',
    name: { en: 'In practice today', 'zh-TW': '今天的實務' },
    sub: { en: 'a layer on top, not a new kernel', 'zh-TW': '疊在上面的一層，而不是新的核心' },
    a: {
      en: 'True distributed operating systems (Amoeba, Sprite, Plan 9) remained mostly research. Today’s “distributed OS” experience is built as middleware on ordinary operating systems.',
      'zh-TW':
        '真正的分散式作業系統（Amoeba、Sprite、Plan 9）大多仍停留在研究。今天的「分散式作業系統」體驗，是建在一般作業系統之上的中介軟體。',
    },
    b: {
      en: 'Cluster managers (Kubernetes, Nomad, Slurm) schedule work across nodes; distributed file systems and databases hide replication; service meshes and RPC frameworks hide the network.',
      'zh-TW':
        '叢集管理器（Kubernetes、Nomad、Slurm）在節點間排程工作；分散式檔案系統與資料庫隱藏複製；service mesh 與 RPC 框架隱藏網路。',
    },
    c: {
      en: 'Each layer provides some transparencies and leaks others: timeouts, partial failure and consistency are still the programmer’s problem.',
      'zh-TW': '每一層提供某些透明性，也漏出其他的：逾時、部分失效與一致性仍是程式設計者的問題。',
    },
  },
];

export const TOURS: { id: string; question: Localized; group: Group; select: string }[] = [
  {
    id: 'ssh',
    question: {
      en: 'Is ssh to another host a network OS feature or a distributed OS feature?',
      'zh-TW': 'ssh 到另一台主機是網路作業系統的功能，還是分散式作業系統的功能？',
    },
    group: 'network',
    select: 'login',
  },
  {
    id: 'sql',
    question: {
      en: 'Why does a database run the query on the server instead of sending the table?',
      'zh-TW': '為什麼資料庫在伺服器上執行查詢，而不是把整張表送過去？',
    },
    group: 'distributed',
    select: 'computation',
  },
  {
    id: 'hide',
    question: {
      en: 'What does “transparency” promise — and what can it not hide?',
      'zh-TW': '「透明性」承諾了什麼？又有什麼是它藏不住的？',
    },
    group: 'distributed',
    select: 'transparency',
  },
];
