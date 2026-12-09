import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.uefi':
      'The machine is off. The operating system is on disk, but a CPU can only run code that is in memory — so something must get the kernel there. That is the boot process (bootstrapping): each stage loads a bigger one. This path is a modern UEFI system.',
    'init.bios':
      'The same journey on an older PC with legacy BIOS firmware, which finds the bootloader through the first sector of the disk (the master boot record).',
    'step.reset':
      'Power on. The CPU resets and starts executing at a fixed address (the reset vector) that is mapped to the firmware in flash memory — the only code available.',
    'step.post':
      'The firmware runs the power-on self-test (POST): it initializes the CPU, finds and tests RAM, and sets up basic devices.',
    'step.uefiEntry':
      'UEFI reads its boot entries from non-volatile memory and picks one: a file such as \\EFI\\grub\\grubx64.efi on the EFI System Partition (a small FAT partition on the disk). (With Secure Boot, distributions such as Ubuntu start a signed shim, shimx64.efi, which then loads GRUB.)',
    'step.secureBoot':
      'The firmware reads that file into RAM. If Secure Boot is on, it checks the file’s signature against trusted keys first; an unsigned or altered bootloader is refused.',
    'step.loadEfi':
      'The firmware jumps to the bootloader it just loaded. UEFI can read a FAT file system itself, so the bootloader is a normal file.',
    'step.biosMbr':
      'Legacy BIOS reads the very first sector (512 bytes, the MBR) of the boot disk into RAM at a fixed address. It ends with the signature 0x55AA.',
    'step.mbrCode':
      'The BIOS jumps to the tiny boot code in the MBR. 440 bytes is too little for a real bootloader, so it only finds and loads a larger second stage.',
    'step.stage2':
      'The MBR boot code reads the second-stage bootloader (e.g. GRUB’s core.img, in the sectors right after the MBR) from disk into RAM.',
    'step.stage2Jump':
      'The MBR code jumps to the second stage (e.g. GRUB). Unlike the MBR code, it understands file systems and can show a menu.',
    'step.loadKernel':
      'The bootloader finds the kernel image and an initial RAM file system (initramfs) on disk, loads both into RAM and passes the kernel its command line.',
    'step.kernelStart':
      'The bootloader jumps into the kernel. The kernel decompresses itself if needed and starts running — now the OS is in control.',
    'step.kernelInit':
      'The kernel initializes memory management, interrupt handling, the scheduler and core drivers. On x86-64 the CPU already runs in 64-bit long mode by this point, set up by the UEFI firmware or by the kernel’s early startup code. The bootloader is no longer needed: the kernel now manages all of RAM, including the memory the bootloader (and the MBR code) used.',
    'step.kernelInitUefi':
      'The kernel initializes memory management, interrupt handling, the scheduler and core drivers. On x86-64 the CPU already runs in 64-bit long mode by this point, set up by the UEFI firmware or by the kernel’s early startup code. The bootloader is no longer needed: the kernel now manages all of RAM, including the memory the bootloader used.',
    'step.initramfs':
      'The kernel unpacks the initramfs, a small temporary root file system in RAM, and starts its `/init` as the first user-space process, PID 1. It loads the drivers needed to reach the real disk (storage, RAID, encryption).',
    'step.root':
      'The initramfs `/init` mounts the real root file system. The OS can now read its programs and configuration from disk.',
    'step.init':
      '`/init` switches to the real root (`switch_root`), which frees the temporary initramfs, and executes the real init program from the disk (on most Linux systems systemd). It is still PID 1, the ancestor of almost every other user-space process (helper programs the kernel starts itself, such as modprobe, descend from `kthreadd`).',
    'step.services':
      'init starts system services in dependency order: logging, networking, mounting other file systems, the display manager.',
    'step.login':
      'A login prompt or graphical login appears. The machine is booted; the kernel now waits for events and system calls.',
    'scenario.label': 'Firmware type',
    'scenario.uefi': 'UEFI + GPT',
    'scenario.bios': 'Legacy BIOS + MBR',
    'phase.title': 'Stages',
    'phase.firmware': 'Firmware',
    'phase.bootloader': 'Bootloader',
    'phase.kernel': 'Kernel start',
    'phase.init': 'Init and services',
    'phase.login': 'Login',
    'run.title': 'Running now',
    'run.off': 'Nothing (power off)',
    'run.uefi': 'Firmware (UEFI)',
    'run.bios': 'Firmware (BIOS)',
    'run.mbr': 'MBR boot code',
    'run.bootloader': 'Bootloader (GRUB)',
    'run.kernel': 'Kernel',
    'run.initramfs': 'initramfs /init (PID 1)',
    'run.init': 'init (PID 1)',
    'run.login': 'Login',
    'from.flash': 'from firmware flash',
    'from.disk': 'just read from disk',
    'from.ram': 'already in RAM',
    'ram.title': 'In RAM now',
    'ram.empty': 'nothing yet',
    'ram.mbr': 'MBR (512 bytes)',
    'ram.bootloader': 'bootloader',
    'ram.kernel': 'kernel image',
    'ram.initramfs': 'initramfs',
    'ram.init': 'init',
    'root.title': 'Root file system',
    'root.no': 'not mounted',
    'root.yes': 'mounted',
    'mode.title': 'Mode',
    'mode.off': 'powered off',
    'mode.firmware': 'firmware / bootloader',
    'mode.kernel': 'kernel mode',
    'mode.user': 'user programs running',
  },
  'zh-TW': {
    'init.uefi':
      '機器是關著的。作業系統在磁碟上，但 CPU 只能執行記憶體中的程式碼，所以必須有東西把核心送進去。這就是開機流程（bootstrapping）：每個階段載入下一個更大的階段。這條路徑是現代的 UEFI 系統。',
    'init.bios':
      '同樣的旅程，但發生在使用傳統 BIOS 韌體的舊電腦上，它透過磁碟的第一個磁區（主開機記錄）找到開機載入程式。',
    'step.reset':
      '開機。CPU 重設並從固定的位址（重設向量）開始執行，那個位址對應到快閃記憶體中的韌體，那是唯一可用的程式碼。',
    'step.post': '韌體執行開機自我測試（POST）：初始化 CPU、找出並測試 RAM，並設定基本的裝置。',
    'step.uefiEntry':
      'UEFI 從非揮發性記憶體讀出它的開機項目並選一個：例如 EFI 系統分割區（磁碟上一個很小的 FAT 分割區）中的 \\EFI\\grub\\grubx64.efi 這類檔案。（啟用安全開機時，Ubuntu 等發行版會先執行簽過章的 shim，也就是 shimx64.efi，再由它載入 GRUB。）',
    'step.secureBoot':
      '韌體把那個檔案讀進 RAM。若啟用了安全開機，它會先用受信任的金鑰檢查檔案的簽章；沒有簽章或被竄改的開機載入程式會被拒絕。',
    'step.loadEfi':
      '韌體跳到剛載入的開機載入程式。UEFI 自己就能讀 FAT 檔案系統，所以開機載入程式只是一個普通檔案。',
    'step.biosMbr':
      '傳統 BIOS 把開機磁碟最前面的一個磁區（512 位元組，即 MBR）讀進 RAM 的固定位址。它以簽章 0x55AA 結尾。',
    'step.mbrCode':
      'BIOS 跳到 MBR 中很小的開機程式碼。440 位元組對真正的開機載入程式來說太少，所以它只負責找到並載入較大的第二階段。',
    'step.stage2':
      'MBR 開機程式碼把第二階段的開機載入程式（例如 GRUB 的 core.img，位在 MBR 後面的磁區）從磁碟讀進 RAM。',
    'step.stage2Jump':
      'MBR 程式碼跳到第二階段（例如 GRUB）。和 MBR 程式碼不同，它看得懂檔案系統，也能顯示選單。',
    'step.loadKernel':
      '開機載入程式在磁碟上找到核心映像與初始 RAM 檔案系統（initramfs），把兩者載入 RAM，並把命令列傳給核心。',
    'step.kernelStart':
      '開機載入程式跳進核心。核心視需要解壓縮自己並開始執行，從現在起由作業系統掌控。',
    'step.kernelInit':
      '核心初始化記憶體管理、中斷處理、排程器與基本驅動程式。在 x86-64 上，CPU 此時已處於 64 位元長模式，由 UEFI 韌體或核心早期的啟動程式碼設定好。開機載入程式已經用不到了：核心從此管理全部 RAM，包括開機載入程式（以及 MBR 程式碼）用過的記憶體。',
    'step.kernelInitUefi':
      '核心初始化記憶體管理、中斷處理、排程器與基本驅動程式。在 x86-64 上，CPU 此時已處於 64 位元長模式，由 UEFI 韌體或核心早期的啟動程式碼設定好。開機載入程式已經用不到了：核心從此管理全部 RAM，包括開機載入程式用過的記憶體。',
    'step.initramfs':
      '核心解開 initramfs（放在 RAM 中、小而暫時的根檔案系統），並把其中的 `/init` 當成第一個使用者空間行程 PID 1 啟動。它載入存取真正磁碟所需的驅動程式（儲存、RAID、加密）。',
    'step.root':
      'initramfs 的 `/init` 掛載真正的根檔案系統。作業系統現在能從磁碟讀取它的程式與設定。',
    'step.init':
      '`/init` 切換到真正的根檔案系統（`switch_root`），釋放暫時的 initramfs，並從磁碟執行真正的 init 程式（多數 Linux 系統上是 systemd）。它仍然是 PID 1，幾乎是其他所有使用者空間行程的祖先（核心自己啟動的輔助程式，例如 modprobe，來自 `kthreadd`）。',
    'step.services': 'init 依相依順序啟動系統服務：記錄、網路、掛載其他檔案系統、顯示管理員。',
    'step.login': '出現登入提示或圖形登入畫面。機器開機完成；核心現在等待事件與系統呼叫。',
    'scenario.label': '韌體類型',
    'scenario.uefi': 'UEFI + GPT',
    'scenario.bios': '傳統 BIOS + MBR',
    'phase.title': '階段',
    'phase.firmware': '韌體',
    'phase.bootloader': '開機載入程式',
    'phase.kernel': '核心啟動',
    'phase.init': 'init 與服務',
    'phase.login': '登入',
    'run.title': '現在執行的是',
    'run.off': '沒有（尚未開機）',
    'run.uefi': '韌體（UEFI）',
    'run.bios': '韌體（BIOS）',
    'run.mbr': 'MBR 開機程式碼',
    'run.bootloader': '開機載入程式（GRUB）',
    'run.kernel': '核心',
    'run.initramfs': 'initramfs 的 /init（PID 1）',
    'run.init': 'init（PID 1）',
    'run.login': '登入',
    'from.flash': '來自韌體快閃記憶體',
    'from.disk': '剛從磁碟讀入',
    'from.ram': '已經在 RAM 中',
    'ram.title': '目前在 RAM 中',
    'ram.empty': '還沒有',
    'ram.mbr': 'MBR（512 位元組）',
    'ram.bootloader': '開機載入程式',
    'ram.kernel': '核心映像',
    'ram.initramfs': 'initramfs',
    'ram.init': 'init',
    'root.title': '根檔案系統',
    'root.no': '尚未掛載',
    'root.yes': '已掛載',
    'mode.title': '模式',
    'mode.off': '未通電',
    'mode.firmware': '韌體／開機載入程式',
    'mode.kernel': '核心模式',
    'mode.user': '使用者程式執行中',
  },
});

export type StringKey = keyof (typeof strings)['en'];
