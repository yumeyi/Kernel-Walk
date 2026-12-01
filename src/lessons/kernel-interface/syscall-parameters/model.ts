import type { Localized } from '@/i18n/locales';

export type Group = 'passing' | 'kinds';
export const GROUPS: Group[] = ['passing', 'kinds'];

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

/** Fields: for “passing”: how it works / example / trade-off. For “kinds”: purpose / POSIX examples / Win32 examples. */
export const ITEMS: Item[] = [
  {
    id: 'regs',
    group: 'passing',
    tone: 'ok',
    name: { en: 'In registers', 'zh-TW': '放在暫存器' },
    sub: { en: 'fast, limited to a few values', 'zh-TW': '快，但只能放少數幾個值' },
    a: {
      en: 'The call number and each argument sit in a fixed register. The kernel reads them straight from the saved register set.',
      'zh-TW': '呼叫編號與每個參數放在固定的暫存器。核心直接從儲存的暫存器組讀取。',
    },
    b: {
      en: 'x86-64 Linux: number in `rax`, arguments in `rdi, rsi, rdx, r10, r8, r9` (up to six; note `r10`, not `rcx`, which `syscall` overwrites).',
      'zh-TW':
        'x86-64 Linux：編號在 `rax`，參數在 `rdi, rsi, rdx, r10, r8, r9`（最多六個；注意是 `r10`，因為 `rcx` 會被 `syscall` 覆寫）。',
    },
    c: {
      en: 'Fastest, but there are only a few registers, and each holds one machine word.',
      'zh-TW': '最快，但暫存器只有幾個，每個只能放一個機器字組。',
    },
  },
  {
    id: 'block',
    group: 'passing',
    tone: 'accent',
    name: { en: 'In a memory block (table)', 'zh-TW': '放在記憶體區塊（表）' },
    sub: { en: 'registers hold only the address', 'zh-TW': '暫存器只放位址' },
    a: {
      en: 'The program builds a structure or array in its own memory and passes its address in a register. The kernel copies it in. Linux uses this when six registers are not enough.',
      'zh-TW':
        '程式在自己的記憶體中建立結構或陣列，並把位址放在暫存器。核心把它複製進來。當六個暫存器不夠用時，Linux 就用這種方式。',
    },
    b: {
      en: '`execve(path, argv, envp)` passes pointers to arrays of strings; `ioctl(fd, request, &struct)`; `clone3(&args, size)`.',
      'zh-TW':
        '`execve(path, argv, envp)` 傳遞字串陣列的指標；`ioctl(fd, request, &struct)`；`clone3(&args, size)`。',
    },
    c: {
      en: 'Any number and size of parameters, but the kernel must validate the pointer and copy safely (`copy_from_user`) — a bad address must yield `EFAULT`, not a crash.',
      'zh-TW':
        '參數的數量與大小不限，但核心必須驗證指標並安全地複製（`copy_from_user`）；錯誤的位址必須得到 `EFAULT`，而不是當機。',
    },
  },
  {
    id: 'stack',
    group: 'passing',
    tone: 'warn',
    name: { en: 'On the stack', 'zh-TW': '放在 stack' },
    sub: { en: 'pushed by the program, popped by the OS', 'zh-TW': '由程式推入、作業系統取出' },
    a: {
      en: 'The program pushes arguments on its user stack; the kernel reads them from there.',
      'zh-TW': '程式把參數推入它的使用者 stack；核心從那裡讀取。',
    },
    b: {
      en: 'Used by FreeBSD on 32-bit x86 (amd64 uses registers) and some older conventions, and by the C function-call convention on 32-bit x86.',
      'zh-TW':
        '32 位元 x86 上的 FreeBSD（amd64 改用暫存器）與某些較舊的慣例使用；32 位元 x86 的 C 函式呼叫約定也是如此。',
    },
    c: {
      en: 'Also unlimited in number, but the kernel has to trust nothing about the user stack and must read it with the same safety checks.',
      'zh-TW':
        '數量同樣沒有限制，但核心對使用者 stack 不能有任何信任，必須用同樣的安全檢查來讀取。',
    },
  },
  {
    id: 'process',
    group: 'kinds',
    tone: 'accent',
    name: { en: 'Process control', 'zh-TW': '行程控制' },
    sub: { en: 'create, end, wait, load', 'zh-TW': '建立、結束、等待、載入' },
    a: {
      en: 'Create and terminate processes, load and run programs, wait for events, allocate and free memory.',
      'zh-TW': '建立與終止行程、載入並執行程式、等待事件、配置與釋放記憶體。',
    },
    b: {
      en: '`fork()`, `execve()`, `exit()` (libc: flushes stdio, then `exit_group`), `wait()`, `brk()`/`mmap()`',
      'zh-TW':
        '`fork()`、`execve()`、`exit()`（libc 函式：先清空 stdio，再呼叫 `exit_group`）、`wait()`、`brk()`／`mmap()`',
    },
    c: {
      en: '`CreateProcess()`, `ExitProcess()`, `WaitForSingleObject()`, `VirtualAlloc()`',
      'zh-TW': '`CreateProcess()`、`ExitProcess()`、`WaitForSingleObject()`、`VirtualAlloc()`',
    },
  },
  {
    id: 'file',
    group: 'kinds',
    tone: 'ok',
    name: { en: 'File management', 'zh-TW': '檔案管理' },
    sub: { en: 'create, open, read, write', 'zh-TW': '建立、開啟、讀取、寫入' },
    a: {
      en: 'Create, delete, open, close, read, write and reposition files; get and set their attributes.',
      'zh-TW': '建立、刪除、開啟、關閉、讀取、寫入、移動檔案位置，以及取得與設定它們的屬性。',
    },
    b: {
      en: '`open()`, `read()`, `write()`, `close()`, `unlink()`',
      'zh-TW': '`open()`、`read()`、`write()`、`close()`、`unlink()`',
    },
    c: {
      en: '`CreateFile()`, `ReadFile()`, `WriteFile()`, `CloseHandle()`, `DeleteFile()`',
      'zh-TW': '`CreateFile()`、`ReadFile()`、`WriteFile()`、`CloseHandle()`、`DeleteFile()`',
    },
  },
  {
    id: 'device',
    group: 'kinds',
    tone: 'warn',
    name: { en: 'Device management', 'zh-TW': '裝置管理' },
    sub: { en: 'request, use, release devices', 'zh-TW': '要求、使用、釋放裝置' },
    a: {
      en: 'Request and release devices, read, write and reposition, attach or detach logical devices. UNIX folds this into the file interface.',
      'zh-TW':
        '要求與釋放裝置、讀取、寫入、移動位置，以及附加或卸除邏輯裝置。UNIX 把這些併入檔案介面。',
    },
    b: {
      en: '`ioctl()`, `read()`, `write()` on `/dev/…`',
      'zh-TW': '`ioctl()`、對 `/dev/…` 做 `read()`、`write()`',
    },
    c: {
      en: '`SetConsoleMode()`, `ReadConsole()`, `WriteConsole()`, `DeviceIoControl()`',
      'zh-TW': '`SetConsoleMode()`、`ReadConsole()`、`WriteConsole()`、`DeviceIoControl()`',
    },
  },
  {
    id: 'info',
    group: 'kinds',
    tone: 'muted',
    name: { en: 'Information maintenance', 'zh-TW': '資訊維護' },
    sub: { en: 'time, process info, system data', 'zh-TW': '時間、行程資訊、系統資料' },
    a: {
      en: 'Get or set the time and date, system data, and process, file or device attributes.',
      'zh-TW': '取得或設定日期與時間、系統資料，以及行程、檔案或裝置的屬性。',
    },
    b: {
      en: '`getpid()`, `clock_gettime()`, `nanosleep()`, `alarm()`',
      'zh-TW': '`getpid()`、`clock_gettime()`、`nanosleep()`、`alarm()`',
    },
    c: {
      en: '`GetCurrentProcessId()`, `SetTimer()`, `Sleep()`',
      'zh-TW': '`GetCurrentProcessId()`、`SetTimer()`、`Sleep()`',
    },
  },
  {
    id: 'comm',
    group: 'kinds',
    tone: 'accent',
    name: { en: 'Communications', 'zh-TW': '通訊' },
    sub: {
      en: 'pipes, sockets, shared memory',
      'zh-TW': 'Pipe（管道）、socket（通訊端）、共享記憶體',
    },
    a: {
      en: 'Create and delete connections, send and receive messages, attach remote devices, share memory.',
      'zh-TW': '建立與刪除連線、傳送與接收訊息、附加遠端裝置、共享記憶體。',
    },
    b: {
      en: '`pipe()`, `socket()`, `send()`/`recv()`, `shm_open()` (libc: `openat()` under `/dev/shm`), `mmap()`',
      'zh-TW':
        '`pipe()`、`socket()`、`send()`／`recv()`、`shm_open()`（libc 函式：在 `/dev/shm` 下 `openat()`）、`mmap()`',
    },
    c: {
      en: '`CreatePipe()`, `CreateFileMapping()`, `MapViewOfFile()`',
      'zh-TW': '`CreatePipe()`、`CreateFileMapping()`、`MapViewOfFile()`',
    },
  },
  {
    id: 'prot',
    group: 'kinds',
    tone: 'warn',
    name: { en: 'Protection', 'zh-TW': '保護' },
    sub: { en: 'permissions and access', 'zh-TW': '權限與存取' },
    a: {
      en: 'Control access to resources: get and set permissions, allow or deny users.',
      'zh-TW': '控制對資源的存取：取得與設定權限、允許或拒絕使用者。',
    },
    b: {
      en: '`chmod()`, `umask()`, `chown()`, `setuid()`',
      'zh-TW': '`chmod()`、`umask()`、`chown()`、`setuid()`',
    },
    c: {
      en: '`SetFileSecurity()`, `InitializeSecurityDescriptor()`, `SetSecurityDescriptorGroup()`',
      'zh-TW':
        '`SetFileSecurity()`、`InitializeSecurityDescriptor()`、`SetSecurityDescriptorGroup()`',
    },
  },
];

export const TOURS: { id: string; question: Localized; group: Group; select: string }[] = [
  {
    id: 'many',
    question: {
      en: 'A Linux system call needs more arguments than fit in its six registers. How are they passed?',
      'zh-TW': '某個 Linux 系統呼叫的參數多到六個暫存器放不下，要怎麼傳遞？',
    },
    group: 'passing',
    select: 'block',
  },
  {
    id: 'fast',
    question: {
      en: 'Which method is fastest for a call with one or two arguments?',
      'zh-TW': '對只有一兩個參數的呼叫，哪種方式最快？',
    },
    group: 'passing',
    select: 'regs',
  },
  {
    id: 'fork',
    question: { en: 'Which category does fork() belong to?', 'zh-TW': 'fork() 屬於哪一類？' },
    group: 'kinds',
    select: 'process',
  },
  {
    id: 'chmod',
    question: { en: 'And chmod()?', 'zh-TW': 'chmod() 呢？' },
    group: 'kinds',
    select: 'prot',
  },
  {
    id: 'ioctl',
    question: {
      en: 'Where does the “everything else” call ioctl() fit?',
      'zh-TW': '什麼都能做的 ioctl() 屬於哪一類？',
    },
    group: 'kinds',
    select: 'device',
  },
];
