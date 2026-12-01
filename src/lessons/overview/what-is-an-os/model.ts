import type { Localized } from '@/i18n/locales';

export type Tab = 'layers' | 'roles';
export const TABS: Tab[] = ['layers', 'roles'];

export interface Item {
  id: string;
  tab: Tab;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  name: Localized;
  sub: Localized;
  role: Localized;
  example: Localized;
  note: Localized;
}

export const ITEMS: Item[] = [
  {
    id: 'user',
    tab: 'layers',
    tone: 'muted',
    name: { en: 'Users', 'zh-TW': '使用者' },
    sub: { en: 'people, other machines', 'zh-TW': '人、其他機器' },
    role: {
      en: 'Have goals — write a report, play music, serve a web page — and know nothing about CPUs or disks.',
      'zh-TW': '有各自的目標（寫報告、播放音樂、提供網頁），卻不需要知道 CPU 或磁碟。',
    },
    example: { en: 'Someone clicking “Save”.', 'zh-TW': '某人按下「儲存」。' },
    note: {
      en: 'The OS exists so users and programmers do not have to deal with raw hardware.',
      'zh-TW': '作業系統存在的目的，就是讓使用者與程式設計師不必直接面對原始硬體。',
    },
  },
  {
    id: 'apps',
    tab: 'layers',
    tone: 'accent',
    name: { en: 'Application programs', 'zh-TW': '應用程式' },
    sub: {
      en: 'browsers, editors, databases, compilers',
      'zh-TW': '瀏覽器、編輯器、資料庫、編譯器',
    },
    role: {
      en: 'Solve users’ problems by combining computation with files, memory, network and screen, all requested from the OS.',
      'zh-TW': '結合運算與檔案、記憶體、網路、螢幕來解決使用者的問題；這些資源都向作業系統索取。',
    },
    example: {
      en: 'A text editor calls `open()`, `read()` and `write()`.',
      'zh-TW': '文字編輯器呼叫 `open()`、`read()` 與 `write()`。',
    },
    note: {
      en: 'Programs are written once against the OS interface instead of once per machine.',
      'zh-TW': '程式針對作業系統的介面寫一次，不必為每台機器各寫一次。',
    },
  },
  {
    id: 'os',
    tab: 'layers',
    tone: 'ok',
    name: { en: 'Operating system', 'zh-TW': '作業系統' },
    sub: { en: 'kernel + system programs', 'zh-TW': '核心 + 系統程式' },
    role: {
      en: 'Manages the hardware, shares it among programs and offers them a simpler interface. The always-running part is the **kernel**.',
      'zh-TW':
        '管理硬體、讓程式共用它，並提供較簡單的介面。一直在執行的那一部分稱為**核心**（kernel）。',
    },
    example: {
      en: 'Scheduling processes, enforcing permissions, caching disk blocks.',
      'zh-TW': '排程行程、強制執行權限、快取磁碟區塊。',
    },
    note: {
      en: 'There is no single agreed boundary: shells, libraries and tools may or may not be “part of the OS”.',
      'zh-TW': '並沒有公認的明確界線：shell、函式庫與工具算不算作業系統的一部分，各有說法。',
    },
  },
  {
    id: 'hw',
    tab: 'layers',
    tone: 'warn',
    name: { en: 'Hardware', 'zh-TW': '硬體' },
    sub: {
      en: 'CPU, memory, disks, network, I/O devices',
      'zh-TW': 'CPU、記憶體、磁碟、網路、I/O 裝置',
    },
    role: {
      en: 'Provides the basic computing resources. It is fast, limited and shared.',
      'zh-TW': '提供基本的運算資源，速度快、數量有限、必須共用。',
    },
    example: {
      en: 'A laptop with an 8-core CPU, 16 GB of RAM, an SSD, Wi-Fi and a keyboard.',
      'zh-TW': '一台筆電：8 個 CPU 核心、16 GB RAM、一顆 SSD、Wi-Fi 與鍵盤。',
    },
    note: {
      en: 'Every device has its own quirks — hence drivers.',
      'zh-TW': '每種裝置都有自己的特性，所以需要驅動程式。',
    },
  },
  {
    id: 'allocator',
    tab: 'roles',
    tone: 'ok',
    name: { en: 'Resource allocator', 'zh-TW': '資源配置者' },
    sub: { en: 'fair, efficient sharing', 'zh-TW': '公平而有效率地共用' },
    role: {
      en: 'Many programs want the CPU, memory, disk space and devices at once. The OS decides who gets what and when, aiming for efficiency and fairness.',
      'zh-TW':
        '許多程式同時想要 CPU、記憶體、磁碟空間與裝置。作業系統決定誰在何時得到什麼，目標是效率與公平。',
    },
    example: {
      en: 'The scheduler picks which process runs next; the memory manager picks which pages stay in RAM.',
      'zh-TW': '排程器挑選下一個要執行的行程；記憶體管理員挑選哪些 page（分頁）留在 RAM。',
    },
    note: {
      en: 'Conflicting requests need a policy — see the lesson OS Services and “Mechanism vs. Policy”.',
      'zh-TW': '衝突的要求需要政策，見「作業系統服務與「機制／政策」分離」一課。',
    },
  },
  {
    id: 'control',
    tab: 'roles',
    tone: 'warn',
    name: { en: 'Control program', 'zh-TW': '控制程式' },
    sub: { en: 'prevent errors and misuse', 'zh-TW': '防止錯誤與誤用' },
    role: {
      en: 'Supervises the execution of user programs so that one faulty or malicious program cannot damage the others or the machine itself.',
      'zh-TW': '監督使用者程式的執行，避免某個出錯或惡意的程式破壞其他程式或機器本身。',
    },
    example: {
      en: 'A wild pointer can crash or corrupt only that process (a segmentation fault if it hits an unmapped address); other processes are untouched.',
      'zh-TW':
        '亂指的指標最多只會讓那個行程當掉或資料錯亂（指到未對應的位址時發生 segmentation fault），其他行程不受影響。',
    },
    note: {
      en: 'This needs hardware help: dual mode, memory protection and a timer.',
      'zh-TW': '這需要硬體協助：雙模式、記憶體保護與計時器。',
    },
  },
  {
    id: 'abstraction',
    tab: 'roles',
    tone: 'accent',
    name: {
      en: 'Abstraction layer (extended machine)',
      'zh-TW': '抽象層（擴充機器，extended machine）',
    },
    sub: { en: 'files, processes, address spaces', 'zh-TW': '檔案、行程、位址空間' },
    role: {
      en: 'Turns messy hardware into clean abstractions: disk blocks become files, a CPU becomes many processes, physical memory becomes a private address space.',
      'zh-TW':
        '把雜亂的硬體變成乾淨的抽象：磁碟區塊變成檔案、一個 CPU 變成許多行程、實體記憶體變成私有的位址空間。',
    },
    example: {
      en: 'A program reads “a file”; the OS knows about sectors, caches and drivers.',
      'zh-TW': '程式讀的是「一個檔案」；作業系統才知道磁區、快取與驅動程式。',
    },
    note: {
      en: 'Good abstractions hide the details, bad ones leak them.',
      'zh-TW': '好的抽象隱藏細節，壞的抽象則會洩漏細節。',
    },
  },
];

export const TOURS: { id: string; question: Localized; tab: Tab; select: string }[] = [
  {
    id: 'share',
    question: {
      en: 'Two programs both want the CPU. Who decides?',
      'zh-TW': '兩個程式都想用 CPU，誰來決定？',
    },
    tab: 'roles',
    select: 'allocator',
  },
  {
    id: 'crash',
    question: {
      en: 'Why does a crashing program not take the whole machine down?',
      'zh-TW': '為什麼一個程式當掉不會拖垮整台機器？',
    },
    tab: 'roles',
    select: 'control',
  },
  {
    id: 'file',
    question: {
      en: 'Where does the idea of a “file” come from?',
      'zh-TW': '「檔案」這個概念從哪裡來？',
    },
    tab: 'roles',
    select: 'abstraction',
  },
  {
    id: 'kernel',
    question: { en: 'Which layer is the kernel part of?', 'zh-TW': '核心屬於哪一層？' },
    tab: 'layers',
    select: 'os',
  },
];
