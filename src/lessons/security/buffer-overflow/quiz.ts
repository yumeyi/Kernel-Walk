import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'In the frame shown, buf is 16 bytes and the saved frame pointer is 8 bytes. How many input bytes can be written before the next one lands on the return address?',
      'zh-TW':
        '在所示的 stack frame（堆疊框）中，buf 是 16 位元組、儲存的 frame pointer（框指標）是 8 位元組。總共寫入多少個輸入位元組之後，再下一個位元組就會落在返回位址上？',
    },
    answer: 24,
    unit: { en: 'bytes', 'zh-TW': '位元組' },
    explanation: {
      en: '16 + 8 = 24. Byte number 24 (counting from 0) is the first byte of the return address. Step through the “Crafted input” scenario to see the 24 filler bytes.',
      'zh-TW':
        '16 + 8 = 24。第 24 個位元組（從 0 開始算）是返回位址的第一個位元組。請逐步看「精心構造的輸入」情境中的 24 個填充位元組。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the root cause of the overflow in this program?',
      'zh-TW': '這個程式發生溢位的根本原因是什麼？',
    },
    options: [
      {
        en: '`strcpy` copies until a zero byte without knowing the buffer size',
        'zh-TW': '`strcpy` 一路複製到零位元組為止，卻不知道緩衝區大小',
      },
      { en: 'The stack grows toward lower addresses', 'zh-TW': 'Stack 往低位址成長' },
      {
        en: 'The return address is stored above the buffer instead of in a separate stack',
        'zh-TW': '返回位址放在緩衝區上方，而不是放在另一個獨立的 stack',
      },
      { en: 'The CPU lacks a protection bit', 'zh-TW': 'CPU 沒有保護位元' },
    ],
    answer: 0,
    explanation: {
      en: 'Storing return addresses on the stack is how calls work; the bug is the unchecked copy. The fix is to bound the copy (`snprintf`, `strlcpy`, or an explicit length check) or use a memory-safe language.',
      'zh-TW':
        '把返回位址放在 stack（堆疊）上是呼叫運作的方式；漏洞出在沒有檢查的複製。修正方式是限制複製長度（`snprintf`、`strlcpy` 或明確的長度檢查），或改用記憶體安全的語言。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In the hijack scenario, no machine code is injected. Why does this still count as running attacker-chosen behavior?',
      'zh-TW': '在劫持情境中沒有注入任何機器碼。為什麼這仍然算是執行攻擊者選定的行為？',
    },
    options: [
      {
        en: 'It reuses code that is already in the program, chosen by the overwritten return address',
        'zh-TW': '它重用程式中已有的程式碼，由被覆寫的返回位址來選定',
      },
      { en: 'The input contains a virus', 'zh-TW': '輸入裡含有病毒' },
      {
        en: 'The kernel treats the input as code once it has overwritten the return address',
        'zh-TW': '輸入覆寫返回位址之後，核心就會把它當成程式碼執行',
      },
      { en: 'It does not count', 'zh-TW': '這不算' },
    ],
    answer: 0,
    explanation: {
      en: 'This is the idea behind return-to-function and return-oriented programming. It is why marking the stack non-executable (next lesson) is not enough on its own.',
      'zh-TW':
        '這就是 return-to-function 與 ROP（return-oriented programming，返回導向程式設計）背後的想法。這也是為什麼光把 stack 標成不可執行（下一課）並不夠。',
    },
  },
];

export default quiz;
