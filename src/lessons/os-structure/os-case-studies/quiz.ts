import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which description fits Apple’s XNU kernel?',
      'zh-TW': '哪一個描述符合 Apple 的 XNU 核心？',
    },
    options: [
      {
        en: 'A hybrid: Mach plus a BSD layer and I/O Kit, all in one kernel address space',
        'zh-TW': '混合式核心：Mach 加上 BSD 層與 I/O Kit，全部在同一個核心位址空間',
      },
      {
        en: 'A pure microkernel: Mach in the kernel, with BSD and drivers as user-space servers',
        'zh-TW': '純微核心：核心只有 Mach，BSD 與驅動程式都是使用者空間的伺服器',
      },
      { en: 'The Linux kernel with a new name', 'zh-TW': '換了名字的 Linux 核心' },
      { en: 'A layered kernel from the 1960s', 'zh-TW': '1960 年代的分層核心' },
    ],
    answer: 0,
    explanation: {
      en: 'Mach provides tasks, threads, ports and virtual memory; BSD provides the POSIX API, file systems and networking; they share one address space for speed.',
      'zh-TW':
        'Mach 提供任務、執行緒、port 與虛擬記憶體（virtual memory）；BSD 提供 POSIX API、檔案系統（file system）與網路；兩者為了速度共用同一個位址空間（address space）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does Android add to the Linux kernel in order to support its app model?',
      'zh-TW': 'Android 為了支援它的 app 模型，在 Linux 核心上加了什麼？',
    },
    options: [
      {
        en: 'The Binder IPC driver, with a framework and runtime (ART) on top',
        'zh-TW': 'Binder IPC 驅動程式，上面再加上框架與執行環境（ART）',
      },
      { en: 'A completely different kernel', 'zh-TW': '一個完全不同的核心' },
      {
        en: 'Nothing; apps call Linux system calls directly and the kernel checks app permissions',
        'zh-TW': '什麼都沒加；app 直接呼叫 Linux 系統呼叫，由核心檢查 app 權限',
      },
      { en: 'A Windows compatibility layer', 'zh-TW': 'Windows 相容層' },
    ],
    answer: 0,
    explanation: {
      en: 'Each app is an ordinary Linux process with its own UID (user ID); Binder gives apps and system services a fast, permission-checked way to call each other. The Binder driver has been in the main kernel tree (outside staging) since Linux 3.19, but in practice only Android uses it.',
      'zh-TW':
        '每個 app 都是有自己 UID（user ID，使用者編號）的一般 Linux 行程；Binder 給 app 與系統服務一種快速且會檢查權限的互相呼叫方式。Binder 驅動程式自 Linux 3.19 起移出 staging、進入正式核心樹，但實際上只有 Android 會用到。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why do Windows programs call Win32 functions instead of Windows system calls directly?',
      'zh-TW':
        '為什麼 Windows 程式呼叫的是 Win32 函式，而不是直接呼叫 Windows 系統呼叫（system call）？',
    },
    options: [
      {
        en: 'Win32 is the documented, stable API; native system-call numbers change between versions',
        'zh-TW': 'Win32 是有文件且穩定的 API；原生系統呼叫編號會隨版本改變',
      },
      {
        en: 'System calls require administrator rights, so normal programs must go through Win32',
        'zh-TW': '系統呼叫需要系統管理員權限，一般程式只能透過 Win32',
      },
      { en: 'Win32 runs in kernel mode', 'zh-TW': 'Win32 在核心模式執行' },
      { en: 'There are no system calls', 'zh-TW': '沒有系統呼叫' },
    ],
    answer: 0,
    explanation: {
      en: 'Only ntdll.dll (and win32u.dll, for GUI calls) issues the syscall instruction; applications are written against Win32 (or .NET) and stay compatible as the kernel evolves.',
      'zh-TW':
        '只有 ntdll.dll（GUI 呼叫則是 win32u.dll）會發出 syscall 指令；應用程式針對 Win32（或 .NET）撰寫，在核心演進時仍保持相容。',
    },
  },
];

export default quiz;
