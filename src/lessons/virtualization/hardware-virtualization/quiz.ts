import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'With 4-level guest page tables and a 4-level EPT (extended page tables), how many memory references does a TLB-missing access need to find the host-physical address (not counting the data access itself)?',
      'zh-TW':
        '客體（guest）page table（頁表）為 4 層、EPT（extended page tables，延伸分頁表）也是 4 層時，TLB（translation look-aside buffer，轉譯後備緩衝區）未命中的存取要找到主機（host）實體位址，需要幾次記憶體參照（不含存取資料本身）？',
    },
    answer: 24,
    explanation: {
      en: 'Each of the 4 guest levels needs 4 EPT references plus 1 guest-entry read = 5, so 20; the final guest-physical address needs 4 more EPT references: 24 = 5 × 5 − 1. A native walk needs 4.',
      'zh-TW':
        '4 個客體層各需要 4 次 EPT 參照加上 1 次讀取客體項目 = 5，共 20；最後的客體實體位址還要 4 次 EPT 參照：24 = 5 × 5 − 1。原生的走訪只需 4 次。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does hardware virtualization (VT-x, AMD-V) change compared with trap-and-emulate on old x86?',
      'zh-TW':
        '與舊 x86 上的 trap-and-emulate（陷入並模擬）相比，硬體虛擬化（VT-x、AMD-V）改變了什麼？',
    },
    options: [
      {
        en: 'A guest mode in which privileged code runs natively and exits only on chosen events',
        'zh-TW': '一種客體模式：特權程式碼直接執行，只在選定的事件發生時造成 VM exit',
      },
      { en: 'It removes the hypervisor', 'zh-TW': '它讓 hypervisor 不再需要' },
      {
        en: 'Every guest instruction is now translated by the CPU itself instead of by the hypervisor',
        'zh-TW': '每個客體指令改由 CPU 本身轉譯，而不再由 hypervisor 處理',
      },
      { en: 'It only speeds up disks', 'zh-TW': '它只讓磁碟變快' },
    ],
    answer: 0,
    explanation: {
      en: 'The guest kernel no longer has to be deprivileged or rewritten. Sensitive instructions are handled by the VMCS (virtual-machine control structure) controls and exit reasons, so the Popek–Goldberg problem disappears.',
      'zh-TW':
        '客體核心不再需要被降低特權或被改寫。敏感指令由 VMCS（virtual-machine control structure，虛擬機器控制結構）的控制欄位與 exit 原因處理，所以 Popek–Goldberg 的問題就消失了。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does an EPT violation tell the hypervisor?',
      'zh-TW': 'EPT violation 告訴 hypervisor 什麼？',
    },
    options: [
      {
        en: 'The guest touched a guest-physical page that has no (or an insufficient) host mapping',
        'zh-TW': '客體碰到一個沒有（或權限不足的）主機映射的 guest-physical page',
      },
      {
        en: 'The guest’s own page table is corrupt and must be rebuilt by the hypervisor',
        'zh-TW': '客體自己的 page table 損毀了，必須由 hypervisor 重建',
      },
      { en: 'The CPU is overheating', 'zh-TW': 'CPU 過熱' },
      { en: 'A device interrupted', 'zh-TW': '有裝置發出中斷' },
    ],
    answer: 0,
    explanation: {
      en: 'It is the second-level page fault. Usually the hypervisor allocates a frame for the page (lazy allocation) or emulates an access to a virtual device’s memory-mapped I/O (MMIO); it can also change the page’s permissions. Ordinary guest page faults stay inside the guest.',
      'zh-TW':
        '它是第二層的 page fault（分頁錯誤）。hypervisor 通常是替該 page 配置一個 frame（延遲配置），或模擬對虛擬裝置的記憶體映射 I/O（memory-mapped I/O，MMIO）存取；也可以改變該 page 的權限。一般的 guest page fault 則留在客體內部。',
    },
  },
];

export default quiz;
