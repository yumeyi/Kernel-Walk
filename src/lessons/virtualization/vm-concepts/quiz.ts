import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which of these is a type 2 (hosted) hypervisor?',
      'zh-TW': '下列何者是 type 2（寄居式）hypervisor？',
    },
    options: [
      { en: 'VirtualBox', 'zh-TW': 'VirtualBox' },
      { en: 'VMware ESXi', 'zh-TW': 'VMware ESXi' },
      { en: 'Xen', 'zh-TW': 'Xen' },
      { en: 'IBM LPAR', 'zh-TW': 'IBM LPAR' },
    ],
    answer: 0,
    explanation: {
      en: 'VirtualBox runs as an application on a host OS. ESXi and Xen run directly on the hardware (type 1), and LPARs (logical partitions) are implemented in firmware (type 0).',
      'zh-TW':
        'VirtualBox 是在主機（host）作業系統上執行的應用程式。ESXi 與 Xen 直接在硬體上執行（type 1），LPAR（logical partition，邏輯分割區）則實作在韌體（firmware）中（type 0）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can a running virtual machine be moved between hosts?',
      'zh-TW': '為什麼執行中的虛擬機器（virtual machine）可以在主機之間搬移？',
    },
    options: [
      {
        en: 'All its state—memory, CPU registers, virtual devices—is data the hypervisor can copy',
        'zh-TW': '它的全部狀態（記憶體、CPU 暫存器、虛擬裝置）都是 hypervisor 能複製的資料',
      },
      { en: 'Because it has no state', 'zh-TW': '因為它沒有狀態' },
      {
        en: 'The VM’s memory stays on shared storage, so only the CPU registers have to move',
        'zh-TW': 'VM 的記憶體內容一直存放在共享的網路儲存上，所以遷移時只需要搬移 CPU 暫存器',
      },
      { en: 'It cannot be moved', 'zh-TW': '無法搬移' },
    ],
    answer: 0,
    explanation: {
      en: 'The guest only sees virtual hardware, so recreating that on another host with the same state is enough. A process is harder to move: it depends on kernel state, open files and sockets on the old host.',
      'zh-TW':
        '客體（guest）只看得到虛擬硬體，所以在另一台主機上以相同狀態重建它就夠了。行程比較難搬：它倚賴舊主機上的核心狀態、開啟的檔案與 socket。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is a limit of consolidating many VMs (virtual machines) on one server?',
      'zh-TW': '把許多 VM（virtual machine，虛擬機器）整併到一台伺服器上，有什麼限制？',
    },
    options: [
      {
        en: 'Neighbors compete for CPU, memory and I/O, so one busy VM can slow the others',
        'zh-TW': '鄰居會競爭 CPU、記憶體與 I/O，所以一個忙碌的 VM 可能拖慢其他 VM',
      },
      {
        en: 'The VMs cannot be isolated from each other, so a crash in one takes down the rest',
        'zh-TW': '這些 VM 之間根本無法互相隔離，只要其中一台當機，就會連帶拖垮其他所有 VM',
      },
      { en: 'Guests lose their disk', 'zh-TW': '客體會失去磁碟' },
      { en: 'There is no limit', 'zh-TW': '沒有限制' },
    ],
    answer: 0,
    explanation: {
      en: 'Isolation is about safety, not performance. Resource limits, reservations and monitoring are how providers keep the “noisy neighbor” in check.',
      'zh-TW':
        '隔離談的是安全，不是效能。資源上限、保留額度與監控，是業者控制「吵鬧的鄰居」的方式。',
    },
  },
];

export default quiz;
