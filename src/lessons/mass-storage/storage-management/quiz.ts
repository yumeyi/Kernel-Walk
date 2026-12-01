import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What does the operating system do when it performs “logical formatting” of a partition?',
      'zh-TW': '作業系統對分割區（partition）做「邏輯格式化」時，做的是什麼？',
    },
    options: [
      {
        en: 'Divides the disk into sectors with headers and ECC so the controller can find them',
        'zh-TW': '把磁碟切成帶有標頭與 ECC 的磁區，讓控制器能找到它們',
      },
      {
        en: 'Writes the initial file-system data structures (empty directory, free-space map, metadata)',
        'zh-TW': '寫入檔案系統最初的資料結構（空目錄、空閒空間紀錄、metadata）',
      },
      { en: 'Tests the drive for bad sectors only', 'zh-TW': '只測試硬碟有沒有壞磁區' },
      { en: 'Installs the boot loader', 'zh-TW': '安裝開機載入程式' },
    ],
    answer: 1,
    explanation: {
      en: 'Physical (low-level) formatting is done by the manufacturer. Logical formatting creates the file system inside a partition so that it can hold files.',
      'zh-TW':
        '實體（低階）格式化（formatting）由製造商完成。邏輯格式化則在分割區內建立檔案系統（file system），讓它能存放檔案。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'On a UEFI (Unified Extensible Firmware Interface) machine, the disk’s partitions are named by globally unique identifiers (GUIDs) in a GUID partition table (GPT). Where does the firmware get the boot loader from?',
      'zh-TW':
        '在 UEFI（Unified Extensible Firmware Interface，統一可延伸韌體介面）機器上，磁碟的分割區以 GUID（globally unique identifier，全域唯一識別碼）標示，記錄在 GPT（GUID partition table，GUID 磁碟分割表）中。韌體（firmware）從哪裡取得開機載入程式（bootloader）？',
    },
    options: [
      {
        en: 'The 446-byte boot code in sector 0 (the MBR)',
        'zh-TW': '第 0 磁區（MBR）裡 446 位元組的開機程式碼',
      },
      {
        en: 'A .efi file on the FAT32 EFI System Partition',
        'zh-TW': 'FAT32 格式的 EFI 系統分割區上的 .efi 檔案',
      },
      { en: 'The backup GPT header at the end of the disk', 'zh-TW': '磁碟尾端的 GPT 備份標頭' },
      {
        en: 'The initial RAM disk loaded with the kernel',
        'zh-TW': '與核心一起載入的初始 RAM 磁碟',
      },
    ],
    answer: 1,
    explanation: {
      en: 'GPT holds no boot code. UEFI follows an NVRAM (non-volatile RAM) boot entry that names the EFI (Extensible Firmware Interface) system partition (ESP) by its unique GUID and the .efi file; it opens the partition with its own FAT (File Allocation Table) driver and runs that file. With no boot entry, it looks for the ESP by its type GUID and runs `\\EFI\\BOOT\\BOOTX64.EFI`. Sector 0 only holds a protective MBR (master boot record); the initial RAM disk comes later, loaded by the boot loader.',
      'zh-TW':
        'GPT 不含開機程式碼。UEFI 依照 NVRAM（non-volatile RAM，非揮發性 RAM）開機項目開機：項目以唯一 GUID 指名 EFI（Extensible Firmware Interface，可延伸韌體介面）系統分割區（ESP），並指定 .efi 檔案；UEFI 用自己的 FAT（File Allocation Table，檔案配置表）驅動程式開啟該分割區並執行這個檔案。沒有開機項目時，才依類型 GUID 找 ESP，並執行 `\\EFI\\BOOT\\BOOTX64.EFI`。第 0 磁區（sector）只有保護性 MBR（master boot record，主開機紀錄）；初始 RAM 磁碟則是之後由開機載入程式載入的。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'An MBR partition table stores block numbers in 32 bits. With 512-byte sectors, what is the largest addressable disk size in TiB?',
      'zh-TW':
        'MBR 分割區表以 32 位元儲存區塊編號。在 512 位元組磁區下，可定址的最大磁碟容量是多少 TiB？',
    },
    answer: 2,
    unit: 'TiB',
    explanation: {
      en: '2³² sectors × 512 bytes = 2⁴¹ bytes = 2 TiB. GPT uses 64-bit block numbers.',
      'zh-TW': '2³² 個磁區 × 512 位元組 = 2⁴¹ 位元組 = 2 TiB。GPT 使用 64 位元的區塊編號。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the difference between sector sparing and sector slipping?',
      'zh-TW': '磁區替補（sparing）與磁區滑移（slipping）有什麼差別？',
    },
    options: [
      {
        en: 'Sparing remaps the bad sector to a spare; slipping shifts sectors by one to keep them in order',
        'zh-TW': '替補把壞磁區改對應到備用磁區；滑移把磁區依序往後移一格以保持順序',
      },
      {
        en: 'Sparing is done by the OS file system, while slipping is done inside the drive',
        'zh-TW': '替補由作業系統的檔案系統處理，滑移則由磁碟機內部處理',
      },
      {
        en: 'Sparing recovers the lost data, slipping does not',
        'zh-TW': '替補能救回遺失的資料，滑移不行',
      },
      { en: 'They are two names for the same thing', 'zh-TW': '它們是同一件事的兩個名稱' },
    ],
    answer: 0,
    explanation: {
      en: 'Both are done by the drive. Sparing keeps the cost to one remapped block but may add a seek; slipping keeps sequential access sequential but copies more sectors once.',
      'zh-TW':
        '兩者都由硬碟完成。替補只重新映射一個區塊，但可能多一次 seek（尋軌）；滑移讓循序存取（sequential access）維持循序，但要多複製一些磁區。',
    },
  },
];

export default quiz;
