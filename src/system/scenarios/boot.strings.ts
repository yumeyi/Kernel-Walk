/** Narration for the boot scenario. */
export const bootStrings = {
  en: {
    'scenario.boot': 'Boot',
    'variant.uefi': 'UEFI + Linux',
    'boot.power.1':
      'Power on. The CPU comes out of reset and starts at the reset vector, an address near the top of 4 GiB that maps to the firmware’s flash chip, so its very first instruction fetch goes to the firmware.',
    'boot.power.2':
      'Power on. Both cores come out of reset, but only CPU 0, the bootstrap processor, starts running: it fetches its first instruction from the reset vector, which maps to the firmware’s flash chip. CPU 1 waits for a start signal.',
    'boot.post':
      'The UEFI firmware initializes the memory controller and RAM, enumerates the PCIe devices, sets up the interrupt controllers and finds the boot device. Nothing of the operating system is in memory yet.',
    'boot.loader':
      'The firmware reads the boot loader (for example GRUB), an EFI program on the SSD’s EFI system partition, into RAM and runs it.',
    'boot.kernel':
      'The boot loader loads the compressed Linux kernel image and the initramfs (a small root file system with early tools and drivers) into RAM and passes the kernel command line.',
    'boot.entry':
      'The boot loader jumps to the kernel’s entry point. The firmware’s boot services are shut down, and from now on the kernel runs the machine at the highest privilege level.',
    'boot.setup':
      'The kernel switches to page tables it builds itself (mapping its own code high in the address space; on x86-64 paging is already on, since 64-bit mode requires it), sets up its memory allocators, installs the interrupt descriptor table and the system-call entry, and programs the local APIC timer so it will regain control regularly.',
    'boot.smp':
      'CPU 0 wakes CPU 1 by sending INIT and Startup inter-processor interrupts through its APIC. CPU 1 runs a short start-up routine, switches to 64-bit kernel mode, and joins the scheduler as an idle CPU.',
    'boot.drivers':
      'The kernel probes the devices and binds drivers to them: the NVMe driver finds the SSD, and the keyboard and display drivers register. These drivers are built into the kernel; drivers built as modules are loaded a little later from the initramfs, by udev in early user space.',
    'boot.init':
      'The kernel creates the first user process: `/init` from the initramfs runs as PID 1 in user mode. Nearly every later user-space process descends from it (kernel-only threads, kthreads such as kswapd, descend from `kthreadd`, PID 2, and so do the few user-mode helpers the kernel starts itself, such as `modprobe`).',
    'boot.mount':
      '`/init` mounts the real root file system from the SSD, switches to it (deleting the initramfs files to free their memory), then calls `execve()` to replace itself with systemd from the real root. Still PID 1, but a new program with a new address space.',
    'boot.services.1':
      'systemd starts the configured services. For the login prompt it calls `fork()`; the child runs briefly on CPU 0 and calls `execve()` to become agetty, then waits in CPU 0’s ready queue as P2. (systemd 255+ actually uses `posix_spawn()`, a vfork-like clone, and a helper `systemd-executor` that performs the `execve()`.)',
    'boot.services.2':
      'systemd starts the configured services. For the login prompt it calls `fork()`; the scheduler places the child P2 on idle CPU 1 and wakes that CPU from `hlt` with an inter-processor interrupt (IPI); there P2 calls `execve()` to become agetty. (systemd 255+ actually uses `posix_spawn()`, a vfork-like clone, and a helper `systemd-executor` that performs the `execve()`.)',
    'boot.prompt.1':
      'systemd waits for events, so the scheduler runs P2, which writes “login: ” through the console driver to the screen.',
    'boot.prompt.2':
      'P2 writes “login: ” through the console driver to the screen from CPU 1, while systemd waits for events and CPU 0 idles.',
    'boot.done':
      'Booted: firmware → boot loader → kernel → PID 1 → services. From here on, everything happens in response to interrupts and system calls.',
    'obs.boot.0':
      'Time spent in firmware, boot loader, kernel and user space during the last boot.',
    'obs.boot.1': 'Kernel messages of this boot: memory map, CPUs brought up, drivers probed.',
    'obs.boot.2': 'The command line the boot loader passed to the kernel.',
    'obs.boot.3': 'PID 1, the first user process, and its parent (0: started by the kernel).',
    'obs.boot.4': 'Kernel modules loaded so far.',
  },
  'zh-TW': {
    'scenario.boot': '開機',
    'variant.uefi': 'UEFI＋Linux',
    'boot.power.1':
      '按下電源。CPU 離開重設狀態後，從重設向量（reset vector）開始執行；這個位址在 4 GiB 頂端附近，映射到韌體的快閃記憶體晶片，所以 CPU 的第一次取指令就是向韌體取。',
    'boot.power.2':
      '按下電源。兩個 CPU 核心都離開重設狀態，但只有 CPU 0（開機處理器）開始執行：它從映射到韌體快閃記憶體的重設向量取得第一道指令。CPU 1 則等待啟動訊號。',
    'boot.post':
      'UEFI 韌體初始化記憶體控制器與 RAM，列舉 PCIe 裝置，設定中斷控制器，並找出開機裝置。此時記憶體中還沒有任何作業系統的東西。',
    'boot.loader':
      '韌體從 SSD 的 EFI 系統分割區讀入開機載入程式（例如 GRUB，它是一個 EFI 程式），放進 RAM 並執行。',
    'boot.kernel':
      '開機載入程式把壓縮過的 Linux 核心映像與 initramfs（內含早期工具與驅動程式的小型根檔案系統）載入 RAM，並傳入核心命令列參數。',
    'boot.entry':
      '開機載入程式跳到核心的進入點。韌體的開機服務隨之結束，從此由核心以最高特權等級掌控整台機器。',
    'boot.setup':
      '核心改用自己建立的 page table（頁表），把自己的程式碼映射到位址空間的高處（x86-64 的 64 位元模式本來就必須開啟 paging），設定記憶體配置器，安裝中斷描述子表（IDT）與系統呼叫入口，並設定 local APIC 計時器，讓自己能定期取回控制權。',
    'boot.smp':
      'CPU 0 透過自己的 APIC 送出 INIT 與 Startup 處理器間中斷（IPI）喚醒 CPU 1。CPU 1 執行一小段啟動程式、切換到 64 位元核心模式，以閒置 CPU 的身分加入排程。',
    'boot.drivers':
      '核心偵測裝置並綁定驅動程式：NVMe 驅動程式找到 SSD，鍵盤與顯示驅動程式完成註冊。這些是編進核心的驅動程式；編成模組的驅動程式稍後才由早期使用者空間的 udev 從 initramfs 載入。',
    'boot.init':
      '核心建立第一個使用者行程：initramfs 裡的 `/init` 以 PID 1 在使用者模式執行。之後幾乎所有使用者空間行程都是它的後代（只在核心中執行的核心執行緒，即 kthread，例如 kswapd，來自 PID 2 的 `kthreadd`；核心自己啟動的少數使用者模式輔助程式，例如 `modprobe`，也是 `kthreadd` 的後代）。',
    'boot.mount':
      '`/init` 掛載（mount）SSD 上真正的根檔案系統並切換過去（同時刪除 initramfs 的檔案以釋放記憶體），再呼叫 `execve()` 把自己換成真正根目錄裡的 systemd。仍然是 PID 1，但已是新的程式與新的位址空間。',
    'boot.services.1':
      'systemd 啟動設定好的服務。為了登入提示，它呼叫 `fork()`；子行程在 CPU 0 上短暫執行，呼叫 `execve()` 換成 agetty，之後以 P2 的身分在 CPU 0 的就緒佇列等待。（systemd 255 起實際用 `posix_spawn()`，一種類似 vfork 的 clone，再由輔助程式 `systemd-executor` 執行 `execve()`。）',
    'boot.services.2':
      'systemd 啟動設定好的服務。為了登入提示，它呼叫 `fork()`；排程器把子行程 P2 放到閒置的 CPU 1 上，並以處理器間中斷（IPI，inter-processor interrupt）把該 CPU 從 `hlt` 喚醒；P2 在那裡呼叫 `execve()` 換成 agetty。（systemd 255 起實際用 `posix_spawn()`，一種類似 vfork 的 clone，再由輔助程式 `systemd-executor` 執行 `execve()`。）',
    'boot.prompt.1':
      'systemd 開始等待事件，於是排程器執行 P2；P2 經由主控台驅動程式把「login: 」寫到螢幕上。',
    'boot.prompt.2':
      'P2 在 CPU 1 上經由主控台驅動程式把「login: 」寫到螢幕上；systemd 等待事件，CPU 0 閒置。',
    'boot.done':
      '開機完成：韌體 → 開機載入程式 → 核心 → PID 1 → 各項服務。從此以後，一切都是為了回應中斷與系統呼叫而發生。',
    'obs.boot.0': '上次開機在韌體、開機載入程式、核心與使用者空間各花了多少時間。',
    'obs.boot.1': '這次開機的核心訊息：記憶體布局、啟動的 CPU、偵測到的驅動程式。',
    'obs.boot.2': '開機載入程式傳給核心的命令列參數。',
    'obs.boot.3': 'PID 1（第一個使用者行程）以及它的父行程（0 代表由核心啟動）。',
    'obs.boot.4': '目前已載入的核心模組。',
  },
};
