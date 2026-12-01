import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'In trap-and-emulate, what happens when the deprivileged guest kernel executes a privileged instruction?',
      'zh-TW':
        '在 trap-and-emulate（陷入並模擬）中，已降低特權的客體（guest）核心執行特權指令（privileged instruction）時，會發生什麼事？',
    },
    options: [
      {
        en: 'It traps; the hypervisor applies the instruction to the guest’s virtual state and resumes it',
        'zh-TW': '發生陷入；hypervisor 把指令效果套用到客體的虛擬狀態後再讓它繼續',
      },
      {
        en: 'The instruction runs on the real CPU, and the hypervisor undoes its effect afterwards',
        'zh-TW': '指令在真正的 CPU 上執行，之後再由 hypervisor 撤銷它的效果',
      },
      { en: 'The guest is killed', 'zh-TW': '客體被殺掉' },
      { en: 'Nothing: it is ignored', 'zh-TW': '什麼都沒有：被忽略' },
    ],
    answer: 0,
    explanation: {
      en: 'The trap hands control to the hypervisor, which applies the instruction’s effect to the structure it keeps for that virtual CPU (vCPU) instead of the real hardware.',
      'zh-TW':
        'trap（陷阱）把控制權交給 hypervisor（虛擬機器監視器），由它把這條指令的效果套用在它為這個虛擬 CPU（vCPU）保存的結構上，而不是真實的硬體。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why did classic x86 not support pure trap-and-emulate?',
      'zh-TW': '為什麼傳統的 x86 無法支援單純的 trap-and-emulate？',
    },
    options: [
      {
        en: '`pushf` reads the real flags and `popf` silently ignores a change to IF; neither traps in user mode',
        'zh-TW': '`pushf` 讀到真實的旗標，`popf` 默默忽略對 IF 的修改，在使用者模式下都不會陷入',
      },
      { en: 'x86 has no user mode', 'zh-TW': 'x86 沒有使用者模式' },
      {
        en: 'x86 privileged instructions trap only in ring 3, but guest kernels run in ring 0',
        'zh-TW': 'x86 的特權指令只在 ring 3 才會陷入，但客體核心在 ring 0 執行',
      },
      {
        en: 'It did support it; VMware used binary translation only to make guest kernels run faster',
        'zh-TW': '它其實完全支援；VMware 用二進位翻譯只是為了讓客體核心跑得更快',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Popek and Goldberg require every sensitive instruction to be privileged. x86 violated this, which is why VMware used binary translation, and why later CPUs added hardware virtualization.',
      'zh-TW':
        'Popek 與 Goldberg 要求每個敏感指令都是特權指令。x86 違反了這點，所以 VMware 使用二進位翻譯（binary translation），也是後來的 CPU 加入硬體虛擬化（hardware virtualization）的原因。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does binary translation keep a translation cache?',
      'zh-TW': '為什麼二進位翻譯要保留轉譯快取？',
    },
    options: [
      {
        en: 'So each block of guest code is scanned and rewritten once, then reused at full speed',
        'zh-TW': '讓每個客體程式碼區塊只掃描與改寫一次，之後以全速重複使用',
      },
      {
        en: 'To keep the guest’s original code, so the translation can be undone after each run',
        'zh-TW': '為了保留客體原本的程式碼，每次執行後都能還原轉譯',
      },
      { en: 'To encrypt the guest', 'zh-TW': '為了加密客體' },
      { en: 'It does not', 'zh-TW': '它沒有' },
    ],
    answer: 0,
    explanation: {
      en: 'Translation costs time; loops and frequently called kernel paths run the same blocks again and again, so the cache amortizes the cost.',
      'zh-TW': '翻譯要花時間；迴圈與經常被呼叫的核心路徑會一再執行同樣的區塊，所以快取把成本攤平。',
    },
  },
];

export default quiz;
