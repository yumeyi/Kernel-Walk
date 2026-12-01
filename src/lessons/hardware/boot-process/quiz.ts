import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Why can’t a CPU just run the operating system straight from the disk at power-on?',
      'zh-TW': '為什麼 CPU 在開機時不能直接從磁碟執行作業系統？',
    },
    options: [
      {
        en: 'It executes only from memory or firmware, so a loader must first copy the kernel into RAM',
        'zh-TW': 'CPU 只能執行記憶體或韌體中的程式，必須先由載入程式把核心放進 RAM',
      },
      { en: 'Disks are too slow to be read at all', 'zh-TW': '磁碟太慢，根本讀不了' },
      {
        en: 'The disk controller answers only after the kernel’s own driver has initialized it',
        'zh-TW': '磁碟控制器要等核心自己的驅動程式初始化後才會回應，而這需要核心先執行',
      },
      { en: 'The CPU cannot read disks', 'zh-TW': 'CPU 無法讀取磁碟' },
    ],
    answer: 0,
    explanation: {
      en: 'That is bootstrapping: the firmware (in flash) starts a bootloader, which starts the kernel.',
      'zh-TW':
        '這就是 bootstrapping：韌體（在快閃記憶體中）啟動開機載入程式（bootloader），再由它啟動核心。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the initramfs for?',
      'zh-TW': 'initramfs 是做什麼用的？',
    },
    options: [
      {
        en: 'A temporary root file system in RAM with the drivers needed to mount the real root',
        'zh-TW': '放在 RAM 中的暫時根檔案系統，含有掛載真正根目錄所需的驅動程式',
      },
      {
        en: 'A compressed copy of the kernel that the boot loader falls back to if the main one fails',
        'zh-TW': '核心的壓縮備份，主核心啟動失敗時由開機載入程式改用它',
      },
      { en: 'The BIOS settings', 'zh-TW': 'BIOS 設定' },
      { en: 'The user’s home directory', 'zh-TW': '使用者的家目錄' },
    ],
    answer: 0,
    explanation: {
      en: 'Before it can mount the real root, the kernel may need a driver — for RAID (redundant array of independent disks), encryption or a special disk controller; the initramfs supplies those.',
      'zh-TW':
        '核心在掛載真正的根之前，可能需要先載入某個驅動程式，例如 RAID（redundant array of independent disks，獨立磁碟備援陣列）、加密或特殊磁碟控制器的驅動程式；initramfs 提供它們。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does Secure Boot check?',
      'zh-TW': '安全開機（Secure Boot）檢查什麼？',
    },
    options: [
      {
        en: 'That the bootloader (and then kernel) is signed by a trusted key before it is run',
        'zh-TW': '開機載入程式（以及之後的核心）在執行前，是否由受信任的金鑰簽署',
      },
      {
        en: 'That the disk is encrypted with a key stored in the TPM (Trusted Platform Module) before the OS is loaded',
        'zh-TW':
          '在載入作業系統之前，確認磁碟已用 TPM（Trusted Platform Module，信賴平台模組）中的金鑰加密',
      },
      { en: 'That the disk has no bad sectors', 'zh-TW': '磁碟有沒有壞磁區' },
      { en: 'That the network is available', 'zh-TW': '網路是否可用' },
    ],
    answer: 0,
    explanation: {
      en: 'It protects the boot chain from tampering (such as bootkits). Each stage verifies the next.',
      'zh-TW': '它保護開機鏈不被竄改（例如 bootkit）。每個階段都驗證下一個階段。',
    },
  },
];

export default quiz;
