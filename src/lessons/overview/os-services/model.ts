import type { Localized } from '@/i18n/locales';

export type Group = 'user' | 'system';
export const GROUPS: Group[] = ['user', 'system'];

export interface Item {
  id: string;
  group: Group;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  name: Localized;
  sub: Localized;
  what: Localized;
  example: Localized;
  where: Localized;
}

export const ITEMS: Item[] = [
  {
    id: 'ui',
    group: 'user',
    tone: 'accent',
    name: { en: 'User interface', 'zh-TW': '使用者介面' },
    sub: { en: 'GUI, touch, command line', 'zh-TW': '圖形介面、觸控、命令列' },
    what: {
      en: 'Lets people give commands and see results. A command-line shell reads text and runs programs; a GUI adds windows, menus and pointing.',
      'zh-TW':
        '讓人下達指令並看到結果。命令列 shell（殼層）讀取文字並執行程式；圖形介面則加上視窗、選單與指向操作。',
    },
    example: {
      en: 'bash, PowerShell, the Windows desktop, a phone home screen.',
      'zh-TW': 'bash、PowerShell、Windows 桌面、手機主畫面。',
    },
    where: {
      en: 'Usually a user-level program on top of the kernel, not part of it.',
      'zh-TW': '通常是核心之上的使用者層程式，不屬於核心。',
    },
  },
  {
    id: 'exec',
    group: 'user',
    tone: 'ok',
    name: { en: 'Program execution', 'zh-TW': '程式執行' },
    sub: { en: 'load, run, end', 'zh-TW': '載入、執行、結束' },
    what: {
      en: 'Loads a program into memory, runs it and ends it, normally or abnormally (error).',
      'zh-TW': '把程式載入記憶體、執行它，並讓它正常或異常（錯誤）結束。',
    },
    example: {
      en: '`fork()` and `execve()` on UNIX; `CreateProcess()` on Windows.',
      'zh-TW': 'UNIX 的 `fork()` 與 `execve()`；Windows 的 `CreateProcess()`。',
    },
    where: {
      en: 'Kernel: process management and the loader.',
      'zh-TW': '核心：行程管理與載入器。',
    },
  },
  {
    id: 'io',
    group: 'user',
    tone: 'warn',
    name: { en: 'I/O operations', 'zh-TW': 'I/O 操作' },
    sub: { en: 'files and devices', 'zh-TW': '檔案與裝置' },
    what: {
      en: 'Programs may not talk to devices directly (for protection and efficiency); the OS performs I/O on their behalf.',
      'zh-TW': '程式不能直接與裝置溝通（為了保護與效率）；由作業系統代為執行 I/O。',
    },
    example: {
      en: '`read()` from a keyboard, a disk or a network socket through the same interface.',
      'zh-TW': '用同一個介面從鍵盤、磁碟或網路 socket（通訊端）`read()`。',
    },
    where: { en: 'Kernel: I/O subsystem and drivers.', 'zh-TW': '核心：I/O 子系統與驅動程式。' },
  },
  {
    id: 'fs',
    group: 'user',
    tone: 'accent',
    name: { en: 'File-system manipulation', 'zh-TW': '檔案系統操作' },
    sub: { en: 'create, delete, search, permissions', 'zh-TW': '建立、刪除、搜尋、權限' },
    what: {
      en: 'Create, delete, read, write and search files and directories, and manage their permissions.',
      'zh-TW': '建立、刪除、讀取、寫入、搜尋檔案與目錄，並管理它們的權限。',
    },
    example: {
      en: '`open`, `unlink`, `chmod`, `mkdir`.',
      'zh-TW': '`open`、`unlink`、`chmod`、`mkdir`。',
    },
    where: {
      en: 'Kernel: file systems (see the File-System chapters).',
      'zh-TW': '核心：檔案系統（見檔案系統各章）。',
    },
  },
  {
    id: 'comm',
    group: 'user',
    tone: 'ok',
    name: { en: 'Communication', 'zh-TW': '通訊' },
    sub: { en: 'within and between machines', 'zh-TW': '機器內部與機器之間' },
    what: {
      en: 'Processes exchange information, on one computer through shared memory or message passing, or across a network.',
      'zh-TW': '行程交換資訊，在同一台電腦上用共享記憶體或訊息傳遞，或跨網路進行。',
    },
    example: {
      en: 'Pipes, UNIX sockets, TCP sockets.',
      'zh-TW': 'pipe（管道）、UNIX socket、TCP socket。',
    },
    where: {
      en: 'Kernel: IPC (interprocess communication) and the network stack.',
      'zh-TW': '核心：IPC（interprocess communication，行程間通訊）與網路協定 stack。',
    },
  },
  {
    id: 'error',
    group: 'user',
    tone: 'warn',
    name: { en: 'Error detection', 'zh-TW': '錯誤偵測' },
    sub: { en: 'hardware, I/O and program errors', 'zh-TW': '硬體、I/O 與程式錯誤' },
    what: {
      en: 'Notices errors in the CPU, memory, devices and programs and responds so that computing stays correct: retry, stop the process, report.',
      'zh-TW':
        '察覺 CPU、記憶體、裝置與程式中的錯誤並加以回應，使運算維持正確：重試、終止行程或回報。',
    },
    example: {
      en: 'A page fault on an invalid address ends the process with a segmentation fault; a disk read error returns `EIO`.',
      'zh-TW':
        '存取無效位址的 page fault（分頁錯誤）使行程以 segmentation fault 結束；磁碟讀取錯誤回傳 `EIO`。',
    },
    where: {
      en: 'Kernel, driven by hardware exceptions and interrupts.',
      'zh-TW': '核心，由硬體例外與中斷驅動。',
    },
  },
  {
    id: 'alloc',
    group: 'system',
    tone: 'ok',
    name: { en: 'Resource allocation', 'zh-TW': '資源配置' },
    sub: { en: 'CPU, memory, storage, devices', 'zh-TW': 'CPU、記憶體、儲存、裝置' },
    what: {
      en: 'When many users or programs run at once, the OS divides the CPU, memory, storage and devices among them.',
      'zh-TW': '許多使用者或程式同時執行時，由作業系統把 CPU、記憶體、儲存與裝置分給它們。',
    },
    example: {
      en: 'The CPU scheduler, the memory manager, disk-space quotas.',
      'zh-TW': 'CPU 排程器、記憶體管理員、磁碟空間配額。',
    },
    where: {
      en: 'Kernel. This is where mechanism and policy meet.',
      'zh-TW': '核心。機制與政策就在這裡相遇。',
    },
  },
  {
    id: 'acct',
    group: 'system',
    tone: 'muted',
    name: { en: 'Logging and accounting', 'zh-TW': '記錄與計量' },
    sub: { en: 'who used what', 'zh-TW': '誰用了什麼' },
    what: {
      en: 'Keeps track of which programs use how much of which resources, for billing, statistics and troubleshooting.',
      'zh-TW': '追蹤哪些程式使用多少哪些資源，用於計費、統計與除錯。',
    },
    example: {
      en: '`/proc` counters, `journald`, cgroup usage, audit logs.',
      'zh-TW': '`/proc` 計數器、`journald`、cgroup 用量、稽核日誌。',
    },
    where: {
      en: 'Kernel counters plus user-space daemons.',
      'zh-TW': '核心計數器加上使用者空間的常駐程式。',
    },
  },
  {
    id: 'prot',
    group: 'system',
    tone: 'warn',
    name: { en: 'Protection and security', 'zh-TW': '保護與安全' },
    sub: { en: 'control access, keep outsiders out', 'zh-TW': '控制存取、擋住外人' },
    what: {
      en: '**Protection** controls access to resources by processes and users; **security** defends the system against attacks from outside and inside through authentication and access checks.',
      'zh-TW':
        '**保護**控制行程與使用者對資源的存取；**安全**則透過身分驗證與存取檢查來防禦來自外部與內部的攻擊。',
    },
    example: { en: 'File permissions, passwords, firewalls.', 'zh-TW': '檔案權限、密碼、防火牆。' },
    where: {
      en: 'Kernel plus services; see the Protection and Security chapters.',
      'zh-TW': '核心加上服務；見保護與安全各章。',
    },
  },
];

export const TOURS: { id: string; question: Localized; group: Group; select: string }[] = [
  {
    id: 'open',
    question: {
      en: 'Which service makes `open("report.txt")` work?',
      'zh-TW': '哪一項服務讓 `open("report.txt")` 能運作？',
    },
    group: 'user',
    select: 'fs',
  },
  {
    id: 'segv',
    question: {
      en: 'Who notices a program writing through a bad pointer?',
      'zh-TW': '誰會發現程式透過錯誤的指標寫入？',
    },
    group: 'user',
    select: 'error',
  },
  {
    id: 'two',
    question: {
      en: 'Two users both need the CPU right now. Which service decides?',
      'zh-TW': '兩位使用者現在都需要 CPU，哪項服務來決定？',
    },
    group: 'system',
    select: 'alloc',
  },
  {
    id: 'bill',
    question: {
      en: 'A cloud provider bills by CPU-seconds. Which service supplies the numbers?',
      'zh-TW': '雲端供應商依 CPU 秒數計費，哪項服務提供數字？',
    },
    group: 'system',
    select: 'acct',
  },
];
