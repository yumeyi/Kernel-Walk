import type { Localized } from '@/i18n/locales';

export type Sys = 'linux' | 'windows' | 'macos' | 'android';
export const SYSTEMS: Sys[] = ['linux', 'windows', 'macos', 'android'];

export interface Layer {
  id: string;
  sys: Sys;
  /** Runs in kernel mode? */
  kernel: boolean;
  name: Localized;
  sub: Localized;
  what: Localized;
  example: Localized;
  note: Localized;
}

const L = (
  id: string,
  sys: Sys,
  kernel: boolean,
  name: Localized,
  sub: Localized,
  what: Localized,
  example: Localized,
  note: Localized,
): Layer => ({ id, sys, kernel, name, sub, what, example, note });
const T = (en: string, zh: string): Localized => ({ en, 'zh-TW': zh });

export const LAYERS: Layer[] = [
  // ------------------------------------------------------------------ Linux
  L(
    'linux-apps',
    'linux',
    false,
    T('Applications and shell', '應用程式與 shell'),
    T('bash, browsers, services', 'bash、瀏覽器、各種服務'),
    T(
      'User programs and the init system. They reach the kernel only through system calls (usually via libc).',
      '使用者程式與 init 系統。它們只能透過系統呼叫（通常經由 libc）到達核心。',
    ),
    T('systemd, bash, nginx, Firefox.', 'systemd、bash、nginx、Firefox。'),
    T(
      '“Linux” strictly names the kernel; the rest comes from GNU and other projects (a distribution).',
      '嚴格來說「Linux」只指核心；其餘部分來自 GNU 與其他專案（也就是發行版）。',
    ),
  ),
  L(
    'linux-libc',
    'linux',
    false,
    T('C library (glibc, musl)', 'C 函式庫（glibc、musl）'),
    T('the API most programs use', '多數程式使用的 API'),
    T(
      'Wraps system calls in POSIX functions and adds buffering, string handling, memory allocation.',
      '把系統呼叫包成 POSIX 函式，並加上緩衝、字串處理與記憶體配置。',
    ),
    T('printf(), malloc(), fopen().', 'printf()、malloc()、fopen()。'),
    T('See API, Libraries and System Calls.', '見「API、函式庫與系統呼叫」。'),
  ),
  L(
    'linux-syscall',
    'linux',
    true,
    T('System-call interface', '系統呼叫介面'),
    T(
      'about 370 calls on x86-64 (Linux 6.x), stable ABI',
      'x86-64 上約 370 個（Linux 6.x），穩定的 ABI',
    ),
    T(
      'The boundary: a table of entry points. Linux promises not to break it (“don’t break userspace”).',
      '邊界：一張進入點表。Linux 承諾不破壞它（「不要破壞使用者空間」）。',
    ),
    T('read, write, clone, execve, mmap.', 'read、write、clone、execve、mmap。'),
    T(
      'The ABI is stable; internal kernel interfaces are deliberately not.',
      'ABI 是穩定的；核心內部的介面則刻意不穩定。',
    ),
  ),
  L(
    'linux-core',
    'linux',
    true,
    T('Kernel core', '核心主體'),
    T('scheduler, memory, VFS, networking', '排程器、記憶體、VFS、網路'),
    T(
      'One monolithic kernel in one address space: process scheduling (CFS, then EEVDF since 6.6), virtual memory, the VFS and file systems, the TCP/IP stack, security modules.',
      '位於同一個位址空間的單體式核心：行程排程（CFS，6.6 起為 EEVDF）、虛擬記憶體、VFS 與檔案系統、TCP/IP stack、安全模組。',
    ),
    T('kernel/sched, mm/, fs/, net/.', 'kernel/sched、mm/、fs/、net/。'),
    T(
      'Written mostly in C (Rust support has been added for new drivers).',
      '主要以 C 撰寫（新的驅動程式已可使用 Rust）。',
    ),
  ),
  L(
    'linux-modules',
    'linux',
    true,
    T('Drivers and loadable modules', '驅動程式與可載入模組'),
    T('most of the code base', '占程式碼的大宗'),
    T(
      'Device drivers, file systems and protocols, many of them loadable modules that are linked in at run time.',
      '裝置驅動程式、檔案系統與協定，其中許多是在執行時期連結進來的可載入模組。',
    ),
    T('ext4.ko, nvme.ko, amdgpu.ko.', 'ext4.ko、nvme.ko、amdgpu.ko。'),
    T('Drivers make up most of the kernel source.', '驅動程式占核心原始碼的大部分。'),
  ),
  // ------------------------------------------------------------------ Windows
  L(
    'win-apps',
    'windows',
    false,
    T('Applications and services', '應用程式與服務'),
    T('Win32, .NET, UWP; service processes', 'Win32、.NET、UWP；服務行程'),
    T(
      'Programs call the documented Win32 API. Many system functions are provided by user-mode service processes.',
      '程式呼叫有文件的 Win32 API。許多系統功能由使用者模式的服務行程提供。',
    ),
    T('explorer.exe, services.exe, Office.', 'explorer.exe、services.exe、Office。'),
    T(
      'Windows Subsystem for Linux 2 runs a real Linux kernel in a lightweight virtual machine.',
      'Windows Subsystem for Linux 2 在輕量的虛擬機器中執行真正的 Linux 核心。',
    ),
  ),
  L(
    'win-dll',
    'windows',
    false,
    T('Subsystem DLLs and ntdll', '子系統 DLL 與 ntdll'),
    T('kernel32, user32 → ntdll', 'kernel32、user32 → ntdll'),
    T(
      'Win32 functions are implemented in DLLs that finally call ntdll.dll, the thin layer that executes the actual system-call instruction (GUI calls use win32u.dll).',
      'Win32 函式由多個 DLL 實作，最後呼叫 ntdll.dll，這一薄層才真正執行系統呼叫指令（GUI 相關的呼叫則使用 win32u.dll）。',
    ),
    T('CreateFile → NtCreateFile → syscall.', 'CreateFile → NtCreateFile → syscall。'),
    T(
      'Native system-call numbers change between Windows versions; the Win32 API is the stable interface.',
      '原生系統呼叫編號在不同 Windows 版本間會改變；穩定的介面是 Win32 API。',
    ),
  ),
  L(
    'win-exec',
    'windows',
    true,
    T('Executive', '執行體（Executive）'),
    T('object, process, memory, I/O, security managers', '物件、行程、記憶體、I/O、安全管理員'),
    T(
      'The kernel-mode services: object manager, process and memory managers, I/O manager (which passes I/O request packets down the driver stack), security reference monitor, cache manager.',
      '核心模式的服務：物件管理員、行程與記憶體管理員、I/O 管理員（把 I/O 請求封包沿驅動 stack 往下傳）、安全參考監視器、快取管理員。',
    ),
    T('NtReadFile → I/O manager → IRP.', 'NtReadFile → I/O 管理員 → IRP。'),
    T(
      'NT is usually called a hybrid kernel: microkernel-style components, all in kernel mode.',
      'NT 通常稱為混合式核心：微核心風格的元件，但全都在核心模式。',
    ),
  ),
  L(
    'win-kernel',
    'windows',
    true,
    T('Kernel and drivers', '核心與驅動程式'),
    T('scheduling, interrupts, device drivers', '排程、中斷、裝置驅動程式'),
    T(
      'The kernel proper handles thread scheduling, interrupts and synchronization; device drivers (.sys) are loaded into kernel mode. A growing set of drivers uses user-mode frameworks.',
      '核心本體處理執行緒排程、中斷與同步；裝置驅動程式（.sys）載入到核心模式。愈來愈多驅動程式改用使用者模式的框架。',
    ),
    T('ntoskrnl.exe, storport.sys.', 'ntoskrnl.exe、storport.sys。'),
    T('Driver signing is mandatory on 64-bit Windows.', '64 位元 Windows 強制要求驅動程式簽章。'),
  ),
  L(
    'win-hal',
    'windows',
    true,
    T('Hardware abstraction layer (HAL)', '硬體抽象層（HAL）'),
    T('hides chipset differences', '隱藏晶片組差異'),
    T(
      'A thin layer that hides differences in interrupt controllers, timers and buses, so the same kernel runs on different platforms.',
      '一個薄薄的層，隱藏中斷控制器、計時器與匯流排的差異，使同一個核心能在不同平台上執行。',
    ),
    T(
      'hal.dll; on x64 since Windows 10 version 2004 the kernel (ntoskrnl.exe) contains this layer and hal.dll is only a stub that forwards to it.',
      'hal.dll；在 x64 上，自 Windows 10 2004 版起這一層已在核心（ntoskrnl.exe）裡，hal.dll 只是轉呼叫核心的空殼。',
    ),
    T(
      'It lets one kernel build support different chipsets and boards of the same processor architecture; moving Windows to another instruction set (x86, Itanium, ARM) also meant porting the kernel and memory manager.',
      '它讓同一份核心能支援同一種處理器架構下的不同晶片組與主機板；把 Windows 移植到另一種指令集（x86、Itanium、ARM）時，核心與記憶體管理程式也都要移植。',
    ),
  ),
  // ------------------------------------------------------------------ macOS
  L(
    'mac-apps',
    'macos',
    false,
    T('Applications and frameworks', '應用程式與框架'),
    T('Cocoa/AppKit, SwiftUI, POSIX', 'Cocoa/AppKit、SwiftUI、POSIX'),
    T(
      'Programs use high-level frameworks in Swift and Objective-C, or plain POSIX through libSystem. iOS apps and Mac App Store apps run in sandboxes.',
      '程式使用 Swift 與 Objective-C 的高階框架，或透過 libSystem 使用純 POSIX。iOS 的 app 與 Mac App Store 的 app 在沙箱中執行。',
    ),
    T('Finder, Safari, Xcode.', 'Finder、Safari、Xcode。'),
    T(
      'iOS, iPadOS, watchOS and tvOS share the same kernel family.',
      'iOS、iPadOS、watchOS 與 tvOS 共用同一個核心家族。',
    ),
  ),
  L(
    'mac-darwin',
    'macos',
    false,
    T('Darwin user space', 'Darwin 使用者空間'),
    T('launchd, libSystem, XPC', 'launchd、libSystem、XPC'),
    T(
      'The UNIX-style base: the BSD-derived libc (libSystem), launchd as PID 1 and XPC for talking to system services.',
      'UNIX 風格的基礎：源自 BSD 的 libc（libSystem）、作為 PID 1 的 launchd，以及用來與系統服務溝通的 XPC。',
    ),
    T('launchd, notifyd.', 'launchd、notifyd。'),
    T('macOS is certified UNIX.', 'macOS 通過了 UNIX 認證。'),
  ),
  L(
    'mac-bsd',
    'macos',
    true,
    T('BSD layer', 'BSD 層'),
    T('POSIX API, file systems, networking', 'POSIX API、檔案系統、網路'),
    T(
      'Inside XNU, derived from FreeBSD: the POSIX system calls, VFS and file systems (APFS), the network stack, users and permissions.',
      'XNU 內部，源自 FreeBSD：POSIX 系統呼叫、VFS 與檔案系統（APFS）、網路 stack、使用者與權限。',
    ),
    T('open(), socket(), APFS.', 'open()、socket()、APFS。'),
    T(
      'Applications see the BSD layer’s system calls most of the time.',
      '應用程式大多時候看到的是 BSD 層的系統呼叫。',
    ),
  ),
  L(
    'mac-mach',
    'macos',
    true,
    T('Mach microkernel core', 'Mach 微核心部分'),
    T('tasks, threads, ports, virtual memory', '任務、執行緒、port、虛擬記憶體'),
    T(
      'XNU’s core comes from the Mach microkernel: tasks and threads, message-passing **ports**, virtual memory, scheduling. Unlike a pure microkernel, the BSD layer runs in the same kernel address space.',
      'XNU 的核心來自 Mach 微核心：任務與執行緒、以訊息傳遞的 **port**、虛擬記憶體、排程。和純微核心不同的是，BSD 層與它在同一個核心位址空間中執行。',
    ),
    T('mach_msg(), task_for_pid().', 'mach_msg()、task_for_pid()。'),
    T(
      'XNU = “X is Not Unix”: Mach + BSD + I/O Kit — a hybrid kernel.',
      'XNU = 「X is Not Unix」：Mach + BSD + I/O Kit，是混合式核心。',
    ),
  ),
  L(
    'mac-iokit',
    'macos',
    true,
    T('I/O Kit and drivers', 'I/O Kit 與驅動程式'),
    T('object-oriented C++ driver framework', '物件導向的 C++ 驅動框架'),
    T(
      'An object-oriented driver framework (a restricted C++ subset). Newer DriverKit lets many drivers run in user space instead.',
      '物件導向的驅動框架（受限的 C++ 子集）。較新的 DriverKit 讓許多驅動程式改在使用者空間執行。',
    ),
    T('IOKit drivers, DriverKit extensions.', 'IOKit 驅動程式、DriverKit 擴充功能。'),
    T(
      'An I/O Kit driver (kernel extension) runs inside the kernel, so its bug can crash the whole system; a DriverKit extension runs as a user-space process and cannot.',
      'I/O Kit 驅動程式（核心擴充）在核心內執行，它的錯誤可能讓整個系統當機；DriverKit 擴充則以使用者空間行程執行，不會如此。',
    ),
  ),
  // ------------------------------------------------------------------ Android
  L(
    'and-apps',
    'android',
    false,
    T('Apps', 'app'),
    T('Kotlin/Java, each in its own sandbox', 'Kotlin／Java，各自在自己的沙箱'),
    T(
      'Each app runs as its own Linux process with its own user ID, so the ordinary Linux permission model is the app sandbox; SELinux adds mandatory rules.',
      '每個 app 都是一個自己的 Linux 行程，有自己的使用者 ID，所以一般的 Linux 權限模型就是 app 沙箱；SELinux 再加上強制規則。',
    ),
    T('Maps, a messaging app.', '地圖、通訊 app。'),
    T(
      'Apps are installed from APKs and declare permissions in a manifest.',
      'app 從 APK 安裝，並在 manifest 中宣告權限。',
    ),
  ),
  L(
    'and-framework',
    'android',
    false,
    T('Android framework and runtime (ART)', 'Android 框架與執行階段（ART）'),
    T('system services, Android Runtime', '系統服務、Android Runtime'),
    T(
      'Java/Kotlin APIs (activities, services, content providers) implemented by system_server and others, running on the Android Runtime (ART), which compiles app bytecode ahead of time and just in time.',
      '由 system_server 等實作的 Java／Kotlin API（activity、service、content provider），執行在 Android Runtime（ART）上，ART 會以事先編譯與即時編譯的方式編譯 app 的 bytecode。',
    ),
    T('ActivityManager, PackageManager.', 'ActivityManager、PackageManager。'),
    T(
      'Apps and services talk to each other over **Binder**, an Android-specific IPC mechanism.',
      'app 與服務之間透過 **Binder** 溝通，這是 Android 專用的 IPC 機制。',
    ),
  ),
  L(
    'and-native',
    'android',
    false,
    T('Native libraries and HAL', '原生函式庫與 HAL'),
    T('bionic libc, hardware abstraction layer', 'bionic libc、硬體抽象層'),
    T(
      'Native code uses Android’s own C library (bionic). The HAL, now defined with AIDL (Android Interface Definition Language) interfaces, gives the framework a stable way to use camera, audio, sensors and radios from vendor code.',
      '原生程式碼使用 Android 自己的 C 函式庫（bionic）。HAL 現在以 AIDL（Android Interface Definition Language，Android 介面定義語言）介面定義，讓框架能以穩定的方式使用廠商提供的相機、音訊、感測器與無線電程式碼。',
    ),
    T('libc (bionic), camera HAL.', 'libc（bionic）、相機 HAL。'),
    T(
      'Separating the HAL lets device makers update drivers independently of the OS.',
      '把 HAL 分開，讓裝置廠商能獨立於作業系統更新驅動程式。',
    ),
  ),
  L(
    'and-kernel',
    'android',
    true,
    T('Linux kernel with Android additions', '加上 Android 增補的 Linux 核心'),
    T('Binder driver, power management, SELinux', 'Binder 驅動程式、電源管理、SELinux'),
    T(
      'A modified Linux kernel with extras such as the Binder driver, aggressive power management and memory-pressure handling (low-memory killing is done by a user-space daemon on current versions).',
      '加上一些額外功能的 Linux 核心，例如 Binder 驅動程式、積極的電源管理與記憶體壓力處理（在目前的版本中，記憶體不足時終止行程是由使用者空間的常駐程式負責）。',
    ),
    T('binder.c, wakelocks → suspend control.', 'binder.c、wakelock → 暫停控制。'),
    T(
      'Most Android-specific features have been merged into mainline Linux over the years.',
      '多年來，大部分 Android 專屬的功能都已併入 Linux 主線。',
    ),
  ),
];

export const TOURS: { id: string; question: Localized; sys: Sys; select: string }[] = [
  {
    id: 'syscall-win',
    question: {
      en: 'Which Windows layer actually executes the system-call instruction?',
      'zh-TW': 'Windows 的哪一層真正執行系統呼叫指令？',
    },
    sys: 'windows',
    select: 'win-dll',
  },
  {
    id: 'xnu',
    question: {
      en: 'What three parts is macOS’s XNU kernel built from?',
      'zh-TW': 'macOS 的 XNU 核心由哪三個部分組成？',
    },
    sys: 'macos',
    select: 'mac-mach',
  },
  {
    id: 'binder',
    question: {
      en: 'How do Android apps and system services talk to each other?',
      'zh-TW': 'Android 的 app 與系統服務如何彼此溝通？',
    },
    sys: 'android',
    select: 'and-framework',
  },
  {
    id: 'abi',
    question: {
      en: 'Which interface does Linux promise never to break?',
      'zh-TW': 'Linux 承諾永遠不破壞哪一個介面？',
    },
    sys: 'linux',
    select: 'linux-syscall',
  },
  {
    id: 'hal',
    question: {
      en: 'Which Windows layer hides chipset differences?',
      'zh-TW': 'Windows 的哪一層隱藏晶片組的差異？',
    },
    sys: 'windows',
    select: 'win-hal',
  },
];

export const COMPARE: {
  id: string;
  label: Localized;
  linux: Localized;
  windows: Localized;
  macos: Localized;
  android: Localized;
}[] = [
  {
    id: 'kernel',
    label: T('Kernel design', '核心設計'),
    linux: T('monolithic, modular', '單體式、模組化'),
    windows: T('hybrid (NT)', '混合式（NT）'),
    macos: T('hybrid (XNU: Mach + BSD + I/O Kit)', '混合式（XNU：Mach + BSD + I/O Kit）'),
    android: T('Linux kernel', 'Linux 核心'),
  },
  {
    id: 'drivers',
    label: T('Drivers', '驅動程式'),
    linux: T('in kernel; loadable modules', '在核心中；可載入模組'),
    windows: T(
      'kernel-mode .sys; growing user-mode frameworks',
      '核心模式的 .sys；愈來愈多使用者模式框架',
    ),
    macos: T('I/O Kit; DriverKit in user space', 'I/O Kit；使用者空間的 DriverKit'),
    android: T('Linux drivers + vendor HAL', 'Linux 驅動程式 + 廠商 HAL'),
  },
  {
    id: 'ipc',
    label: T('Main IPC', '主要的 IPC'),
    linux: T('pipes, sockets, D-Bus', 'pipe、socket、D-Bus'),
    windows: T('ALPC, named pipes, COM', 'ALPC、named pipe、COM'),
    macos: T('Mach ports, XPC', 'Mach port、XPC'),
    android: T('Binder', 'Binder'),
  },
  {
    id: 'app',
    label: T('Application interface', '應用程式介面'),
    linux: T('POSIX via libc', '經由 libc 的 POSIX'),
    windows: T('Win32 / .NET', 'Win32 / .NET'),
    macos: T('Cocoa / POSIX', 'Cocoa / POSIX'),
    android: T('Android SDK (ART) / NDK', 'Android SDK（ART）／NDK'),
  },
  {
    id: 'license',
    label: T('Licensing', '授權'),
    linux: T('GPL (open source)', 'GPL（開放原始碼）'),
    windows: T('proprietary', '專有'),
    macos: T('Darwin open source; macOS proprietary', 'Darwin 為開放原始碼；macOS 為專有'),
    android: T(
      'AOSP open source (Apache/GPL); Google services proprietary',
      'AOSP 開放原始碼（Apache／GPL）；Google 服務為專有',
    ),
  },
];
