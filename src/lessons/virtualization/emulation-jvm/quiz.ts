import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What distinguishes emulation from virtualization?',
      'zh-TW': '模擬與虛擬化（virtualization）的差別在哪？',
    },
    options: [
      {
        en: 'Emulation runs code for a different instruction set by reproducing the CPU in software',
        'zh-TW': '模擬是以軟體重現 CPU，來執行為另一種指令集寫的程式碼',
      },
      { en: 'Emulation needs no software', 'zh-TW': '模擬不需要軟體' },
      {
        en: 'Virtualization translates every guest instruction, while emulation runs most of them natively',
        'zh-TW': '虛擬化會轉譯每個客體指令，模擬則讓大多數指令直接執行',
      },
      { en: 'They are the same thing', 'zh-TW': '兩者是同一件事' },
    ],
    answer: 0,
    explanation: {
      en: 'With virtualization the guest’s instructions run natively on the same kind of CPU. With emulation every instruction of a foreign ISA (instruction set architecture) must be interpreted or translated.',
      'zh-TW':
        '虛擬化時，客體（guest）的指令在同類的 CPU 上原生執行。模擬時，外來指令集的每條指令都必須被直譯或翻譯。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does the JVM (Java virtual machine) interpret bytecode first and compile only some methods?',
      'zh-TW':
        '為什麼 JVM（Java virtual machine，Java 虛擬機器）先直譯 bytecode（位元組碼），只編譯其中的一部分方法？',
    },
    options: [
      {
        en: 'Compiling costs time and pays off only for hot code, which profiling finds',
        'zh-TW': '編譯很花時間，只對 profiling 找出的熱點才划算',
      },
      { en: 'The JVM cannot compile', 'zh-TW': 'JVM 不能編譯' },
      {
        en: 'Compiled code is slower at first because it must be verified again on every call',
        'zh-TW': '編譯後的程式碼一開始比較慢，因為每次呼叫都要重新驗證',
      },
      { en: 'To save disk space', 'zh-TW': '為了節省磁碟空間' },
    ],
    answer: 0,
    explanation: {
      en: 'Most code runs once or rarely. Interpreting it starts immediately; the few hot methods are compiled to native code and run much faster — hence the “warm-up” effect.',
      'zh-TW':
        '大部分程式碼只執行一次或很少執行。直譯讓它們立刻開始；少數熱門的方法才被編譯成原生碼，跑得快得多——這就是「暖機」效應。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does the bytecode verifier provide?',
      'zh-TW': 'Bytecode 驗證器提供什麼？',
    },
    options: [
      {
        en: 'Type and stack safety checks before the code runs, so it cannot break the language’s rules',
        'zh-TW': '在執行前檢查型別與 stack 安全，讓程式碼無法違反語言規則',
      },
      {
        en: 'It checks the class file’s digital signature, so only code from trusted vendors is loaded',
        'zh-TW': '它檢查類別檔的數位簽章，只有可信任廠商的程式碼才會被載入',
      },
      { en: 'It makes the program faster', 'zh-TW': '它讓程式變快' },
      { en: 'It replaces the operating system', 'zh-TW': '它取代作業系統' },
    ],
    answer: 0,
    explanation: {
      en: 'This is language-based protection: instead of hardware checking every memory access, the runtime guarantees the code cannot do certain things at all.',
      'zh-TW':
        '這是以語言為基礎的保護：不是由硬體檢查每一次記憶體存取，而是由執行環境保證程式碼根本做不出某些事。',
    },
  },
];

export default quiz;
