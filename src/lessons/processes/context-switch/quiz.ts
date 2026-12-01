import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What does the OS save in the PCB (process control block) when it switches away from a process?',
      'zh-TW':
        '作業系統切換離開某個行程時，在 PCB（process control block，行程控制區塊）中儲存什麼？',
    },
    options: [
      {
        en: 'The CPU state (program counter, registers, …) so the process can resume exactly where it stopped',
        'zh-TW': 'CPU 狀態（程式計數器、暫存器……），讓行程能從停下來的地方精確地繼續',
      },
      {
        en: 'The process’s whole address space, so another process can safely use the same memory',
        'zh-TW': '行程的整個位址空間，讓其他行程可以安全地使用同一塊記憶體',
      },
      { en: 'Only the process’s name', 'zh-TW': '只有行程的名稱' },
      { en: 'Nothing; the CPU remembers', 'zh-TW': '什麼都不存；CPU 會記得' },
    ],
    answer: 0,
    explanation: {
      en: 'The PCB also holds the process’s state, memory-management information, open files and accounting data, but the register contents are what a switch must save and restore.',
      'zh-TW':
        'PCB 還保存行程的狀態、記憶體管理資訊、開啟的檔案與計量資料，但切換時必須儲存與恢復的是暫存器（register）內容。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is switching between two kernel-scheduled threads of the same process usually cheaper than between two processes?',
      'zh-TW': '為什麼同一個行程中兩個由核心排程的執行緒之間的切換，通常比兩個行程之間的切換便宜？',
    },
    options: [
      {
        en: 'The address space does not change, so the page-table base stays and the TLB stays valid',
        'zh-TW': '位址空間不變，所以 page table 基底不變、TLB 仍然有效',
      },
      { en: 'Threads have no registers', 'zh-TW': '執行緒沒有暫存器' },
      { en: 'No kernel code runs', 'zh-TW': '沒有核心程式碼執行' },
      {
        en: 'Threads switch in user space without any timer interrupt, so the kernel never takes part',
        'zh-TW': '執行緒在使用者空間切換，不需計時器中斷，核心完全不參與',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Registers and stack pointer still change. What is saved is the address-space switch and the cold-TLB (translation look-aside buffer) penalty.',
      'zh-TW':
        '暫存器與 stack pointer（堆疊指標）仍然會改變。省下的是位址空間（address space）的切換與 TLB（translation look-aside buffer，轉譯後備緩衝區）變冷的代價。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'During a context switch, how much useful work do the user programs get done?',
      'zh-TW': '在 context switch（內容切換）期間，使用者程式完成了多少有用的工作？',
    },
    options: [
      {
        en: 'None — the switch is pure overhead, so it should not happen too often',
        'zh-TW': '沒有：切換是純粹的 overhead，所以不應該太頻繁',
      },
      {
        en: 'Both programs keep running at half speed while the kernel saves their registers',
        'zh-TW': '兩個程式都以一半的速度繼續執行，同時核心保存暫存器',
      },
      { en: 'The old program keeps running', 'zh-TW': '舊的程式繼續執行' },
      { en: 'It depends on the file system', 'zh-TW': '取決於檔案系統' },
    ],
    answer: 0,
    explanation: {
      en: 'That is why the time slice must be much longer than the switch time (see the quantum trade-off). Today a switch costs on the order of microseconds.',
      'zh-TW':
        '這就是時間配額（time quantum）必須比切換時間長得多的原因（見時間配額的取捨）。現在一次切換約花微秒的量級。',
    },
  },
];

export default quiz;
