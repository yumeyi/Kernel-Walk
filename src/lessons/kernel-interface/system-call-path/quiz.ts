import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'On x86-64 Linux, how does a program tell the kernel which system call it wants?',
      'zh-TW': '在 x86-64 Linux 上，程式如何告訴核心它要哪一個系統呼叫（system call）？',
    },
    options: [
      {
        en: 'It puts the number in rax and the arguments in rdi, rsi, rdx, …, then executes `syscall`',
        'zh-TW': '把編號放進 rax、參數放進 rdi、rsi、rdx…，再執行 `syscall`',
      },
      { en: 'It calls the kernel function by name', 'zh-TW': '直接用名稱呼叫核心函式' },
      { en: 'It writes the name of the call to a file', 'zh-TW': '把呼叫的名稱寫到一個檔案' },
      {
        en: 'It pushes the call’s name on the stack, and the kernel looks it up in a symbol table',
        'zh-TW': '它把系統呼叫的名稱字串推入 stack，核心再到自己的符號表中查出對應的函式位址',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Number and arguments are passed in registers; the kernel indexes its system-call table with the number. The program cannot jump into the kernel itself.',
      'zh-TW':
        '編號與參數經由暫存器（register）傳遞；核心用編號當索引查它的系統呼叫表（system call table）。程式自己不能跳進核心。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A system call fails. How does the C library report this to the program?',
      'zh-TW': '系統呼叫失敗了。C 函式庫（library）如何把這件事回報給程式？',
    },
    options: [
      {
        en: 'It returns -1 and stores the error code in errno',
        'zh-TW': '回傳 -1，並把錯誤碼存進 errno',
      },
      { en: 'It throws a C++ exception', 'zh-TW': '擲出 C++ 例外' },
      { en: 'It terminates the program', 'zh-TW': '終止程式' },
      {
        en: 'It returns a negative error code that the program must decode',
        'zh-TW': '回傳一個負的錯誤碼，由程式自己解讀',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The kernel returns -errno in rax; the libc wrapper turns it into the portable -1 + errno convention.',
      'zh-TW':
        '核心在 rax 回傳 -errno；libc 的 wrapper（包裝函式）把它轉成可攜的「-1 加 errno」慣例。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does the kernel use a table indexed by the system-call number instead of letting programs name kernel addresses?',
      'zh-TW': '為什麼核心用以系統呼叫編號為索引的表，而不是讓程式指定核心位址？',
    },
    options: [
      {
        en: 'So user code can only reach entry points the kernel chose, and every request is validated',
        'zh-TW': '讓使用者程式只能到達核心選定的進入點，而且每個要求都經過驗證',
      },
      { en: 'To make the kernel smaller', 'zh-TW': '讓核心更小' },
      { en: 'Because addresses are secret', 'zh-TW': '因為位址是祕密' },
      {
        en: 'Kernel addresses change at every boot, so programs could not hard-code them anyway',
        'zh-TW': '核心位址每次開機都不同，所以程式本來就無法寫死它們',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A controlled gate is the whole point of protection; the number is checked against the table size before it is used.',
      'zh-TW': '受控的閘門正是保護的重點；編號在使用之前會先對照表的大小檢查。',
    },
  },
];

export default quiz;
