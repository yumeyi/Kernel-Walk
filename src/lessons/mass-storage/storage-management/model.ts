import type { Localized } from '@/i18n/locales';

export type Mode = 'layout' | 'boot' | 'badblock';
export const MODES: readonly Mode[] = ['layout', 'boot', 'badblock'];

export interface Node {
  id: string;
  mode: Mode;
  x: number;
  y: number;
  w: number;
  h: number;
  name: Localized;
  what: Localized;
  how: Localized;
  watch: Localized;
}

export interface Edge {
  id: string;
  mode: Mode;
  from: string;
  to: string;
  label: Localized;
  /** Perpendicular offset so a pair of opposite arrows does not overlap (same sign for both). */
  off?: number;
}

export const NODE_W = 170;
export const NODE_H = 60;
export const VIEW = { w: 640, h: 280 };

const n = (
  mode: Mode,
  id: string,
  x: number,
  y: number,
  name: Localized,
  what: Localized,
  how: Localized,
  watch: Localized,
): Node => ({ id, mode, x, y, w: NODE_W, h: NODE_H, name, what, how, watch });

export const NODES: Node[] = [
  // ---- layout
  n(
    'layout',
    'a-low',
    20,
    110,
    { en: 'Physical formatting', 'zh-TW': '實體（低階）格式化' },
    {
      en: 'Dividing the platters into sectors and writing a header and trailer around each data area. A sector is typically 512 bytes or 4 KB of data plus the controller’s own information: a number and an error-correcting code (ECC).',
      'zh-TW':
        '把碟片分成磁區，並在每個資料區的前後寫入標頭與尾端。一個磁區通常有 512 位元組或 4 KB 的資料，加上控制器自己用的資訊：編號與錯誤更正碼（ECC）。',
    },
    {
      en: 'Done by the manufacturer. On every read the controller recomputes the ECC; it can fix a few flipped bits and report an error otherwise. Today’s “low-level format” tools mostly overwrite the data or issue a secure-erase command; the most a host can do is ask the drive to re-format itself with NVMe (Non-Volatile Memory Express) Format NVM or SCSI (Small Computer System Interface) FORMAT UNIT, for example to change the sector size.',
      'zh-TW':
        '由製造商完成。每次讀取時控制器都會重新計算 ECC；少數翻轉的位元可以修正，否則就回報錯誤。今天的「低階格式化」工具多半只是覆寫資料或發出安全抹除指令；主機最多只能請磁碟機自己重新格式化，例如用 NVMe（Non-Volatile Memory Express）的 Format NVM 或 SCSI（Small Computer System Interface）的 FORMAT UNIT 改變磁區大小。',
    },
    {
      en: 'The other kind, logical formatting, is done later by the operating system: it writes a file system into a partition (the “Partition with a file system” box). The OS only ever sees the data part of a sector, as a numbered logical block.',
      'zh-TW':
        '另一種是邏輯格式化，之後由作業系統完成：它在分割區中寫入檔案系統（見「有檔案系統的分割區」方塊）。作業系統永遠只看得到磁區的資料部分，也就是一個有編號的邏輯區塊。',
    },
  ),
  n(
    'layout',
    'a-disk',
    235,
    20,
    { en: 'Raw disk', 'zh-TW': '原始磁碟' },
    {
      en: 'A numbered array of logical blocks, with no structure yet.',
      'zh-TW': '一排有編號的邏輯區塊，還沒有任何結構。',
    },
    {
      en: 'Before it can hold files, the OS must (1) partition it, (2) create a file system or other structure in each partition (logical formatting). Some programs, such as databases, may use a partition as a raw device with no file system at all.',
      'zh-TW':
        '在能存放檔案之前，作業系統必須（1）分割它，（2）在每個分割區建立檔案系統或其他結構（邏輯格式化）。有些程式（例如資料庫）也可以把分割區當成沒有檔案系統的原始裝置來用。',
    },
    {
      en: 'A virtual machine’s “disk” is often just a file that behaves like this raw block array.',
      'zh-TW': '虛擬機器的「磁碟」通常只是一個行為像這種原始區塊陣列的檔案。',
    },
  ),
  n(
    'layout',
    'a-ptable',
    235,
    110,
    { en: 'Partition table', 'zh-TW': '分割區表' },
    {
      en: 'A small table at the start of the disk saying where each partition begins and how long it is. Two common formats: MBR (the first sector, 4 primary entries, 32-bit block numbers) and GPT (a header plus up to 128 entries by default, 64-bit block numbers, CRC checks, and a backup copy at the end of the disk).',
      'zh-TW':
        '磁碟開頭的一張小表，說明每個分割區從哪裡開始、有多長。常見的有兩種格式：MBR（第一個磁區，4 個主要項目，32 位元區塊編號），以及 GPT（標頭加上預設最多 128 個項目、64 位元區塊編號、CRC 檢查，並在磁碟尾端有備份）。',
    },
    {
      en: 'MBR limits a disk to 2 TiB with 512-byte sectors. GPT removes that limit and is the normal format on UEFI systems; sector 0 holds a protective MBR so that old tools see the disk as in use, and a damaged primary table can be repaired from the backup.',
      'zh-TW':
        'MBR 在 512 位元組磁區下，把磁碟限制在 2 TiB。GPT 沒有這個限制，是 UEFI 系統上的一般格式；第 0 個磁區放著保護性 MBR，讓舊工具把磁碟視為已使用，主要表格損壞時可從備份修復。',
    },
    {
      en: 'A partition is just a range of blocks: it makes one physical disk look like several separate ones.',
      'zh-TW': '分割區只是一段區塊範圍：它讓一顆實體磁碟看起來像好幾顆獨立的磁碟。',
    },
  ),
  n(
    'layout',
    'a-fs',
    450,
    110,
    { en: 'Partition with a file system', 'zh-TW': '有檔案系統的分割區' },
    {
      en: 'A volume (or partition) with a file system on it. Logical formatting writes the initial data structures: an empty directory, a map of free space, and the other metadata (see the file-system implementation lessons).',
      'zh-TW':
        '上面建有檔案系統的磁碟區（volume，或分割區）。邏輯格式化寫入檔案系統最初的資料結構：一個空的目錄、空閒空間的紀錄，以及其他 metadata（見檔案系統實作那幾課）。',
    },
    {
      en: 'To reduce overhead, file systems group blocks into larger units (clusters or blocks of several sectors) and do I/O in those.',
      'zh-TW':
        '為了減少成本，檔案系統會把區塊集合成較大的單位（叢集，或由數個磁區組成的區塊），並以它們為單位做 I/O。',
    },
    {
      en: 'The file system is mounted at a point in the directory tree; Windows shows it as a drive letter, Unix attaches it to a directory.',
      'zh-TW':
        '檔案系統會被掛載（mount）到目錄樹的某個位置；Windows 以磁碟機代號呈現，Unix 則把它接到某個目錄上。',
    },
  ),
  n(
    'layout',
    'a-volume',
    450,
    20,
    { en: 'Volume', 'zh-TW': '磁碟區' },
    {
      en: 'A volume is whatever the file system sits on: one partition, or several partitions and disks combined by a volume manager (for example LVM, or a RAID set).',
      'zh-TW':
        '磁碟區就是檔案系統所在的東西：一個分割區，或由磁碟區管理程式（例如 LVM 或 RAID 組）合併的多個分割區與磁碟。',
    },
    {
      en: 'A volume manager can grow, shrink, snapshot or mirror a volume without the file system knowing the physical layout. Some file systems (ZFS, Btrfs) include volume management.',
      'zh-TW':
        '磁碟區管理程式可以在檔案系統不知道實體配置的情況下，擴大、縮小、做快照或鏡像磁碟區。有些檔案系統（ZFS、Btrfs）本身就包含磁碟區管理。',
    },
    {
      en: 'Where one lesson speaks of “a disk”, a real system often means a volume.',
      'zh-TW': '某一課說「磁碟」時，真實系統裡指的往往是磁碟區。',
    },
  ),
  n(
    'layout',
    'a-swap',
    450,
    200,
    { en: 'Raw partition (swap or database)', 'zh-TW': 'Raw partition（交換空間或資料庫）' },
    {
      en: 'A partition used directly as a sequence of blocks, with no file system: classic swap space, or a database that manages its own storage.',
      'zh-TW':
        '直接當成區塊序列來用的分割區，沒有檔案系統：傳統的交換空間，或自己管理儲存的資料庫。',
    },
    {
      en: 'Skipping the file system avoids its overhead and its caching, which the program may want to control itself.',
      'zh-TW': '跳過檔案系統就避開了它的成本與快取，而程式可能想自己掌控這些。',
    },
    {
      en: 'See swap-space management for how a swap partition or a swap file is used.',
      'zh-TW': '關於交換分割區或交換檔如何使用，見「交換空間管理」。',
    },
  ),
  // ---- boot (only the on-disk structures; the boot sequence itself is the boot-process lesson)
  n(
    'boot',
    'b-fw',
    20,
    110,
    { en: 'Firmware reads the disk', 'zh-TW': '韌體讀取磁碟' },
    {
      en: 'At power-on the firmware (legacy BIOS or UEFI) is the only code that can run, and it understands very little about disks: it can read raw sectors, and UEFI can also read a FAT file system.',
      'zh-TW':
        '電源剛開時，唯一能執行的是韌體（傳統 BIOS 或 UEFI），而它對磁碟懂得很少：只能讀原始磁區，UEFI 另外還能讀 FAT 檔案系統。',
    },
    {
      en: 'So the disk must keep its first piece of boot code, or a pointer to it, at a place the firmware can find without any OS help. Legacy BIOS uses a fixed sector; UEFI uses a partition table and a file path.',
      'zh-TW':
        '因此磁碟必須把第一段開機程式碼（或指向它的資訊）放在韌體不靠作業系統就找得到的位置。傳統 BIOS 用固定的磁區；UEFI 則用分割區表加上檔案路徑。',
    },
    {
      en: 'What the firmware does before and after reading the disk is covered in the boot-process lesson.',
      'zh-TW': '韌體在讀取磁碟之前與之後做了什麼，見開機過程那一課。',
    },
  ),
  n(
    'boot',
    'b-block',
    235,
    20,
    { en: 'MBR (sector 0)', 'zh-TW': 'MBR（第 0 磁區）' },
    {
      en: 'The first 512-byte sector of the disk: 446 bytes of boot code (in today’s layout, 440 bytes of code, a 4-byte disk signature and 2 reserved bytes), a partition table of four 16-byte entries, and the signature bytes 0x55 0xAA at the end.',
      'zh-TW':
        '磁碟最前面的 512 位元組磁區：446 位元組的開機程式碼（現今的版面是 440 位元組程式碼、4 位元組的磁碟簽章與 2 個保留位元組）、四個 16 位元組項目組成的分割區表，以及結尾的簽章位元組 0x55 0xAA。',
    },
    {
      en: 'Legacy BIOS loads this sector into memory, checks the signature and jumps to the boot code. 446 bytes cannot hold a file-system driver, so the code only loads a next stage from sectors it knows (for GRUB, the gap right after the MBR or a small partition).',
      'zh-TW':
        '傳統 BIOS 把這個磁區載入記憶體，檢查簽章後跳到開機程式碼。446 位元組放不下檔案系統驅動程式，所以這段程式碼只會從它知道的磁區載入下一階段（GRUB 用的是緊接在 MBR 後面的空隙或一個小分割區）。',
    },
    {
      en: 'One sector holds both the boot code and the partition table, so a careless boot-loader install can damage the partition table, and vice versa.',
      'zh-TW':
        '開機程式碼與分割區表擠在同一個磁區，所以不小心安裝開機載入程式可能弄壞分割區表，反之亦然。',
    },
  ),
  n(
    'boot',
    'b-gpt',
    235,
    200,
    { en: 'GPT header and entries', 'zh-TW': 'GPT 標頭與項目' },
    {
      en: 'The GUID Partition Table: a header at block 1 and an array of partition entries (usually 128), each with a type GUID, a unique GUID, first and last 64-bit block numbers, and a name.',
      'zh-TW':
        'GUID 分割區表：第 1 區塊的標頭，加上一個分割區項目陣列（通常 128 個），每個項目有類型 GUID、唯一 GUID、64 位元的起訖區塊編號與名稱。',
    },
    {
      en: 'The header and the entries carry CRC32 checksums, and a backup copy sits at the end of the disk, so a damaged table can be detected and repaired. Sector 0 keeps a “protective MBR” that marks the whole disk as used, so old MBR tools do not overwrite it.',
      'zh-TW':
        '標頭與項目都帶有 CRC32 檢查碼，磁碟尾端還有一份備份，所以表格損壞時能偵測並修復。第 0 磁區保留一個「保護性 MBR」，把整顆磁碟標成已使用，讓舊的 MBR 工具不會覆寫它。',
    },
    {
      en: 'GPT itself contains no boot code: UEFI follows an NVRAM boot entry that names the partition (by its unique GUID) and the .efi file; with no entry it looks for the ESP by its type GUID and runs \\EFI\\BOOT\\BOOTX64.EFI.',
      'zh-TW':
        'GPT 本身不含開機程式碼：UEFI 依照 NVRAM 開機項目開機，項目以唯一 GUID 指名分割區，並指定 .efi 檔案；沒有開機項目時，才依類型 GUID 找 ESP，並執行 \\EFI\\BOOT\\BOOTX64.EFI。',
    },
  ),
  n(
    'boot',
    'b-next',
    450,
    110,
    { en: 'Boot loader takes over', 'zh-TW': '交給開機載入程式' },
    {
      en: 'Whichever path was taken, the disk has now delivered a boot loader (GRUB, systemd-boot, the Windows Boot Manager) into memory.',
      'zh-TW':
        '不論走哪一條路徑，磁碟此時都已把開機載入程式（GRUB、systemd-boot、Windows Boot Manager）送進記憶體。',
    },
    {
      en: 'From here on the loader reads the kernel and initial RAM disk through a real file-system driver; the disk layout no longer matters.',
      'zh-TW':
        '之後載入器透過真正的檔案系統驅動程式讀取核心與初始 RAM 磁碟；磁碟的配置就不再重要了。',
    },
    {
      en: 'The rest of the sequence (kernel, root file system, the first process) is the boot-process lesson.',
      'zh-TW': '接下來的流程（核心、根檔案系統、第一個行程）見開機過程那一課。',
    },
  ),
  n(
    'boot',
    'b-esp',
    450,
    200,
    { en: 'EFI System Partition', 'zh-TW': 'EFI 系統分割區（ESP）' },
    {
      en: 'A small FAT32 partition marked with the ESP type GUID. It holds boot loaders as ordinary files, such as \\EFI\\debian\\grubx64.efi, plus the fallback path \\EFI\\BOOT\\BOOTX64.EFI.',
      'zh-TW':
        '一個以 ESP 類型 GUID 標記的小型 FAT32 分割區。它以一般檔案的形式存放開機載入程式，例如 \\EFI\\debian\\grubx64.efi，以及備用路徑 \\EFI\\BOOT\\BOOTX64.EFI。',
    },
    {
      en: 'UEFI boot entries, stored in the firmware’s NVRAM (see `efibootmgr`), name a disk, a partition (by its unique GUID) and a file path. The firmware opens that file through its own FAT driver and runs it.',
      'zh-TW':
        'UEFI 開機項目存放在韌體的 NVRAM 中（可用 `efibootmgr` 查看），記錄磁碟、分割區（以唯一 GUID 指名）與檔案路徑。韌體用自己的 FAT 驅動程式開啟該檔案並執行。',
    },
    {
      en: 'Several systems can share one ESP, each in its own directory, which is how dual boot works on UEFI. On Linux it is usually mounted at /boot/efi.',
      'zh-TW':
        '多個系統可以共用同一個 ESP，各自放在自己的目錄中，UEFI 的雙系統開機就是這樣運作。在 Linux 上它通常掛載在 /boot/efi。',
    },
  ),
  // ---- bad blocks
  n(
    'badblock',
    'k-bad',
    20,
    110,
    { en: 'A sector goes bad', 'zh-TW': '某個磁區壞了' },
    {
      en: 'Magnetic media and flash cells degrade. A read that the ECC can still correct is a soft error: the data is recovered and the controller may note it. A read that cannot be corrected is a hard error: the data is lost.',
      'zh-TW':
        '磁性媒體與快閃記憶體單元會老化。ECC 仍能更正的讀取是軟性錯誤：資料被救回，控制器可能記下這件事。無法更正的讀取則是硬性錯誤：資料遺失。',
    },
    {
      en: 'A sector that keeps producing soft errors may be retired before it fails completely.',
      'zh-TW': '一個不斷產生軟性錯誤的磁區，可能在完全壞掉之前就被汰換。',
    },
    {
      en: 'Old systems left this to the file system (a “bad block” file, or the format command marking blocks); modern drives hide it.',
      'zh-TW':
        '舊系統把這件事交給檔案系統（用「壞區塊」檔案，或由 format 指令標記區塊）；現代硬碟則把它藏起來。',
    },
  ),
  n(
    'badblock',
    'k-spare',
    235,
    20,
    { en: 'Spare sectors', 'zh-TW': '備用磁區' },
    {
      en: 'Extra sectors set aside by the manufacturer that are not part of the logical block range the OS sees (for example a few spare sectors in each cylinder).',
      'zh-TW':
        '製造商另外預留、不屬於作業系統所見邏輯區塊範圍的額外磁區（例如每個磁柱留幾個備用磁區）。',
    },
    {
      en: 'They are used to replace bad ones. An SSD does the same with over-provisioned flash and its translation layer.',
      'zh-TW': '它們用來替換壞掉的磁區。SSD 也用預留的快閃記憶體與轉譯層做同樣的事。',
    },
    {
      en: 'The count of remapped sectors is reported by SMART; a growing number is a warning sign of a failing drive.',
      'zh-TW': '被重新映射的磁區數量可由 SMART 回報；數量持續增加是硬碟快要故障的警訊。',
    },
  ),
  n(
    'badblock',
    'k-sparing',
    235,
    110,
    { en: 'Sector sparing', 'zh-TW': '磁區替補（sparing）' },
    {
      en: 'The controller replaces a bad logical block with a spare sector and remembers the mapping (also called forwarding): later accesses to that block number go to the spare.',
      'zh-TW':
        '控制器用一個備用磁區取代壞的邏輯區塊，並記住這個映射（也稱為 forwarding）：之後對該區塊編號的存取都轉到備用磁區。',
    },
    {
      en: 'The controller first reports the hard error to the OS as a failed read; the data is lost, but the block can be written again. If the spare were far away, the extra seek could defeat a disk-scheduling algorithm that believes in block order.',
      'zh-TW':
        '控制器會先把硬性錯誤當成失敗的讀取回報給作業系統；資料已經遺失，但該區塊可以再次被寫入。若備用磁區離得很遠，多出來的 seek 可能會破壞那些相信區塊順序的磁碟排程演算法。',
    },
    {
      en: 'So drives keep spare sectors in every cylinder (and a spare cylinder) and use one from the same cylinder when possible.',
      'zh-TW':
        '所以硬碟會在每個磁柱（以及一個備用磁柱）留備用磁區，並盡可能使用同一磁柱的備用磁區。',
    },
  ),
  n(
    'badblock',
    'k-slip',
    235,
    200,
    { en: 'Sector slipping', 'zh-TW': '磁區滑移（slipping）' },
    {
      en: 'Instead of one replacement, the sectors between the bad one and the next spare each move down one place (copied starting from the far end), so the logical order stays contiguous.',
      'zh-TW':
        '不是只替換一個，而是把壞磁區與下一個備用磁區之間的磁區都往下挪一格（從遠的那端開始複製），讓邏輯順序保持連續。',
    },
    {
      en: 'It keeps sequential reads sequential, at the cost of copying the shifted sectors once.',
      'zh-TW': '它讓循序讀取維持循序，代價是要把被挪動的磁區複製一次。',
    },
    {
      en: 'Sparing and slipping are both done in the drive’s controller.',
      'zh-TW': '替補與滑移都是在硬碟的控制器中完成的。',
    },
  ),
  n(
    'badblock',
    'k-os',
    450,
    110,
    { en: 'What the OS sees', 'zh-TW': '作業系統看到的樣子' },
    {
      en: 'A clean array of logical blocks. The OS sees at most one failed read; it never sees the remapping, and afterwards the same block number simply works again.',
      'zh-TW':
        '一排乾淨的邏輯區塊。作業系統頂多看到一次失敗的讀取；它看不到重新映射，之後同一個區塊編號就又能正常使用。',
    },
    {
      en: 'File systems can still keep their own bad-block lists (for example fsck can scan and mark blocks), and some (ZFS, Btrfs) also keep checksums to detect silent corruption.',
      'zh-TW':
        '檔案系統仍可保有自己的壞區塊清單（例如 fsck 可以掃描並標記區塊），有些（ZFS、Btrfs）還會用檢查碼偵測無聲的資料損毀。',
    },
    {
      en: 'Hiding errors is convenient, but error detection and RAID (see the next lessons) protect the data itself.',
      'zh-TW': '把錯誤藏起來很方便，但真正保護資料本身的，是錯誤偵測與 RAID（見後面幾課）。',
    },
  ),
];

export const EDGES: Edge[] = [
  {
    id: 'a1',
    mode: 'layout',
    from: 'a-low',
    to: 'a-disk',
    label: {
      en: 'the manufacturer formats the platters into sectors with ECC',
      'zh-TW': '製造商把碟片格式化成帶有 ECC 的磁區',
    },
  },
  {
    id: 'a2',
    mode: 'layout',
    from: 'a-disk',
    to: 'a-ptable',
    label: { en: 'partitioning writes a partition table', 'zh-TW': '分割時寫入分割區表' },
  },
  {
    id: 'a3',
    mode: 'layout',
    from: 'a-ptable',
    to: 'a-volume',
    label: {
      en: 'partitions are grouped into a volume (or one partition is one volume)',
      'zh-TW': '分割區被組成磁碟區（或一個分割區就是一個磁碟區）',
    },
  },
  {
    id: 'a4',
    mode: 'layout',
    from: 'a-ptable',
    to: 'a-swap',
    label: {
      en: 'or is used raw, with no file system',
      'zh-TW': '或直接當原始裝置使用，沒有檔案系統',
    },
  },
  {
    id: 'a5',
    mode: 'layout',
    from: 'a-volume',
    to: 'a-fs',
    label: {
      en: 'logical formatting creates a file system on the volume',
      'zh-TW': '邏輯格式化在磁碟區上建立檔案系統',
    },
  },
  {
    id: 'b1',
    mode: 'boot',
    from: 'b-fw',
    to: 'b-block',
    label: {
      en: 'legacy BIOS reads sector 0, checks 0x55AA and runs its boot code',
      'zh-TW': '傳統 BIOS 讀取第 0 磁區、檢查 0x55AA，再執行其中的開機程式碼',
    },
  },
  {
    id: 'b2',
    mode: 'boot',
    from: 'b-fw',
    to: 'b-gpt',
    label: {
      en: 'UEFI reads the GPT header at block 1 and checks its CRC',
      'zh-TW': 'UEFI 讀取第 1 區塊的 GPT 標頭並檢查 CRC',
    },
  },
  {
    id: 'b3',
    mode: 'boot',
    from: 'b-gpt',
    to: 'b-esp',
    label: {
      en: 'the NVRAM boot entry names the partition by its unique GUID (with no entry, the ESP type GUID finds it)',
      'zh-TW': 'NVRAM 開機項目以唯一 GUID 指名分割區（沒有項目時，才依 ESP 類型 GUID 尋找）',
    },
  },
  {
    id: 'b4',
    mode: 'boot',
    from: 'b-esp',
    to: 'b-next',
    label: {
      en: 'the firmware loads the .efi file named in its NVRAM boot entry',
      'zh-TW': '韌體載入 NVRAM 開機項目所指定的 .efi 檔案',
    },
  },
  {
    id: 'b5',
    mode: 'boot',
    from: 'b-block',
    to: 'b-next',
    label: {
      en: 'the 446-byte boot code loads the next stage from fixed sectors',
      'zh-TW': '446 位元組的開機程式碼從固定的磁區載入下一階段',
    },
  },
  {
    id: 'k1',
    mode: 'badblock',
    from: 'k-bad',
    to: 'k-sparing',
    label: {
      en: 'a hard error: the controller remaps the block to a spare',
      'zh-TW': '硬性錯誤：控制器把該區塊重新映射到備用磁區',
    },
  },
  {
    id: 'k2',
    mode: 'badblock',
    from: 'k-spare',
    to: 'k-sparing',
    label: { en: 'the spare sector takes over', 'zh-TW': '備用磁區接手' },
  },
  {
    id: 'k3',
    mode: 'badblock',
    from: 'k-bad',
    to: 'k-slip',
    label: {
      en: 'or the sectors up to the next spare are shifted by one',
      'zh-TW': '或把到下一個備用磁區之間的磁區都挪一格',
    },
  },
  {
    id: 'k4',
    mode: 'badblock',
    from: 'k-sparing',
    to: 'k-os',
    label: {
      en: 'the OS keeps using the same block number',
      'zh-TW': '作業系統繼續使用同一個區塊編號',
    },
  },
  {
    id: 'k5',
    mode: 'badblock',
    from: 'k-slip',
    to: 'k-os',
    label: {
      en: 'the logical blocks stay in order',
      'zh-TW': '邏輯區塊的順序保持不變',
    },
  },
];

export const nodeOf = (id: string) => NODES.find((x) => x.id === id)!;
