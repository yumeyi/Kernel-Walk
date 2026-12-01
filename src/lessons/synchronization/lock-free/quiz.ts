import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What is the ABA problem?',
      'zh-TW': '什麼是 ABA 問題？',
    },
    options: [
      {
        en: 'A CAS succeeds because the value changed and then changed back since the thread read it',
        'zh-TW': '值在讀取後被改掉又改回原樣，所以 CAS 誤以為沒有變化而成功',
      },
      {
        en: 'CAS fails forever, because each thread’s retry changes the value the other expects',
        'zh-TW': 'CAS 永遠失敗，因為每個執行緒的重試都會改變另一方預期的值',
      },
      { en: 'Two threads receive the same ticket number', 'zh-TW': '兩個執行緒拿到同一個票號' },
    ],
    answer: 0,
    explanation: {
      en: 'CAS (compare-and-swap) checks only “is the value the same?”, not “did anything happen?”. Here the head is A again, but A’s successor is now C instead of B, so installing B as the new head is wrong. The cause is memory reuse: a freed node’s address is handed out again.',
      'zh-TW':
        'CAS（compare-and-swap，比較並交換）只檢查「值有沒有一樣」，不檢查「有沒有發生過什麼事」。這裡 head 又是 A，但 A 的後繼已經是 C 而不是 B，把 B 設為新的 head 就錯了。原因是記憶體重用：已釋放節點的位址又被配出去了。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'How does a version tag (counter) next to the pointer prevent ABA?',
      'zh-TW': '指標旁的版本標籤（計數器）如何防止 ABA？',
    },
    options: [
      {
        en: 'Each successful CAS bumps the tag, so a head that returned to A has a new tag and the stale CAS fails',
        'zh-TW': '每次成功的 CAS 都遞增標籤，回到 A 的 head 標籤不同，舊的 CAS 會失敗',
      },
      {
        en: 'The tag records which thread last read the head, and only that thread may swap it',
        'zh-TW': '標籤記錄最後讀取 head 的是哪個執行緒，只有那個執行緒才可以交換它',
      },
      { en: 'It makes the stack bigger', 'zh-TW': '它讓 stack 變大' },
    ],
    answer: 0,
    explanation: {
      en: 'The pair (pointer, tag) is compared and swapped as one unit with a double-width CAS (or by packing the tag into unused pointer bits). With a full 64-bit tag (double-width CAS) wrap-around takes an enormous number of operations; a tag squeezed into a few spare pointer bits can wrap much sooner.',
      'zh-TW':
        '（指標，標籤）這一對以雙倍寬度的 CAS 一起比較與交換（或把標籤塞進指標沒用到的位元）。用雙倍寬度 CAS 搭配 64 位元標籤時，要經過極大量的操作才會繞回；塞在指標少數空位元的標籤則可能很快繞回。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which of these is another remedy for ABA in lock-free structures?',
      'zh-TW': '下列哪一項也是無鎖資料結構中對付 ABA 的辦法？',
    },
    options: [
      {
        en: 'Safe memory reclamation: never reuse a node someone may still point to (hazard pointers, RCU, GC)',
        'zh-TW': '安全的記憶體回收：有人可能還指著的節點就不重複使用（hazard pointer、RCU、GC）',
      },
      { en: 'Use more threads', 'zh-TW': '使用更多執行緒' },
      {
        en: 'Retrying the CAS in a tight loop until the head has stayed the same twice in a row',
        'zh-TW': '在緊密的迴圈中不斷重試 CAS，直到連續兩次讀到的 head 都完全一樣為止',
      },
    ],
    answer: 0,
    explanation: {
      en: 'ABA needs the address to come back. If a node cannot be freed and reallocated while somebody may still read it, the pointer cannot be recycled. Garbage-collected languages (Java, Go) get this for free.',
      'zh-TW':
        'ABA 需要位址再次出現。如果有人還可能讀取某個節點時，它不會被釋放與重新配置，指標就不會被回收再利用。有垃圾回收（garbage collection）的語言（Java、Go）可以免費得到這項保證。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does “lock-free” guarantee?',
      'zh-TW': '「無鎖」（lock-free）保證了什麼？',
    },
    options: [
      {
        en: 'Some thread always finishes in finitely many steps, though a single thread may retry forever',
        'zh-TW': '總有某個執行緒在有限步內完成，但單一執行緒可能永遠在重試',
      },
      {
        en: 'Every thread finishes within a fixed bound on its own steps, whatever the others do',
        'zh-TW': '不論其他執行緒怎麼做，每個執行緒都能在固定步數內完成',
      },
      { en: 'No atomic instructions are used', 'zh-TW': '完全不使用原子指令' },
    ],
    answer: 0,
    explanation: {
      en: 'That individual guarantee is called wait-free, a stronger property that is much harder to achieve. Lock-free structures also avoid deadlock and priority inversion, because a stalled thread never holds anybody else up.',
      'zh-TW':
        '個別執行緒的保證稱為 wait-free，是更強、也更難達成的性質。無鎖結構也避免了死結（deadlock）與優先權反轉（priority inversion），因為停住的執行緒不會擋住任何人。',
    },
  },
];

export default quiz;
