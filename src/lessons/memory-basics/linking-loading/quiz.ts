import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Ten different programs all use printf from libc. How many physical copies of the library code exist in memory with dynamic linking, compared with static linking?',
      'zh-TW':
        '十個不同的程式都使用 libc 的 printf。與靜態連結（static linking）相比，動態連結（dynamic linking）時記憶體中有幾份函式庫（library）程式碼的實體副本？',
    },
    options: [
      {
        en: 'Dynamic: 1 shared copy. Static: 10 copies.',
        'zh-TW': '動態：共用 1 份。靜態：10 份。',
      },
      { en: 'Dynamic: 10 copies. Static: 1 copy.', 'zh-TW': '動態：10 份。靜態：1 份。' },
      { en: 'Both: 10 copies', 'zh-TW': '兩者都是 10 份' },
      { en: 'Both: 1 copy', 'zh-TW': '兩者都是 1 份' },
    ],
    answer: 0,
    explanation: {
      en: 'A shared library’s code pages are mapped into every process that uses it, backed by the same frames. A statically linked program carries its own copy, so ten programs have ten.',
      'zh-TW':
        '共享函式庫（shared library）的程式碼 page（分頁）會映射到每個使用它的行程，而且都放在同一批 frame（頁框）裡。靜態連結的程式帶著自己的副本，所以十個程式就有十份。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does lazy binding through the PLT (procedure linkage table) and GOT (global offset table) do?',
      'zh-TW':
        '透過 PLT（procedure linkage table，程序連結表）與 GOT（global offset table，全域位移表）的延遲綁定做了什麼？',
    },
    options: [
      {
        en: 'It resolves every function when the program starts, before main runs',
        'zh-TW': '在程式啟動、main 執行之前就解析所有函式',
      },
      {
        en: 'It loads the library when the first byte of main runs',
        'zh-TW': '在 main 的第一個位元組執行時載入函式庫',
      },
      {
        en: 'It resolves a function’s address on its first call and caches it in the GOT',
        'zh-TW': '在函式第一次被呼叫時解析它的位址，並快取在 GOT 中',
      },
      { en: 'It copies the function into the executable', 'zh-TW': '把函式複製進執行檔' },
    ],
    answer: 2,
    explanation: {
      en: 'The first call enters the resolver, which looks the symbol up and writes its address into the GOT; later calls jump straight to it. Functions never called are never resolved.',
      'zh-TW':
        '第一次呼叫會進入解析器，查出符號並把位址寫進 GOT；之後的呼叫就直接跳過去。從未被呼叫的函式永遠不會被解析。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A security bug is fixed in libc. Which programs get the fix without being rebuilt after the library is updated?',
      'zh-TW': 'libc 的一個安全性漏洞被修好了。函式庫更新後，哪些程式不必重新建置就能得到修正？',
    },
    options: [
      { en: 'Only statically linked programs', 'zh-TW': '只有靜態連結的程式' },
      {
        en: 'Dynamically linked programs, at their next start',
        'zh-TW': '動態連結的程式，下次啟動時',
      },
      {
        en: 'All programs, because the kernel patches static ones in memory',
        'zh-TW': '所有程式，因為核心會在記憶體中修補靜態連結的程式',
      },
      { en: 'None until they are recompiled', 'zh-TW': '重新編譯之前都沒有' },
    ],
    answer: 1,
    explanation: {
      en: 'Dynamic programs pick up the new libc.so when they are started again (a process that is already running keeps the old one). Static programs contain the old code and must be relinked.',
      'zh-TW':
        '動態連結的程式在重新啟動時會用到新的 libc.so（已在執行的行程仍用舊的）；靜態連結的程式裡面是舊的程式碼，必須重新連結。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which mechanism lets a running program load a plugin whose name it only learns at run time?',
      'zh-TW': '哪一種機制能讓執行中的程式載入一個名稱要到執行時才知道的外掛？',
    },
    options: [
      { en: 'Static linking', 'zh-TW': '靜態連結' },
      { en: 'Compile-time binding', 'zh-TW': '編譯時期綁定' },
      { en: 'Lazy binding through the PLT', 'zh-TW': '透過 PLT 與 GOT 的延遲綁定' },
      { en: 'dlopen() and dlsym()', 'zh-TW': 'dlopen() 與 dlsym()' },
    ],
    answer: 3,
    explanation: {
      en: 'dlopen() loads and relocates a library by name; dlsym() returns the address of a symbol in it. The linker cannot know such a name in advance.',
      'zh-TW':
        'dlopen() 依名稱載入並重定位函式庫，dlsym() 回傳其中某個符號的位址。連結器（linker）無法事先知道這樣的名稱。',
    },
  },
];

export default quiz;
