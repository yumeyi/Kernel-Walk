import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'A driver’s interrupt handler and its process-context code share a spinlock. Why must the process-context code use `spin_lock_irqsave()` rather than plain `spin_lock()`?',
      'zh-TW':
        '某驅動程式的 ISR（interrupt service routine，中斷處理常式）與它的行程情境程式碼共用一把自旋鎖（spinlock）。為什麼行程情境要用 `spin_lock_irqsave()`，而不是純 `spin_lock()`？',
    },
    options: [
      {
        en: 'An interrupt on the same CPU could spin forever on the lock that its own CPU holds',
        'zh-TW': '同一顆 CPU 上的中斷可能對自己這顆 CPU 持有的鎖永遠自旋',
      },
      {
        en: 'Plain `spin_lock()` does not work on multiprocessors',
        'zh-TW': '純 `spin_lock()` 在多處理器上無法運作',
      },
      { en: 'Interrupts make the lock word non-atomic', 'zh-TW': '中斷會讓鎖的值失去原子性' },
      {
        en: 'Without it, another CPU’s interrupt handler could take the lock while this CPU still holds it',
        'zh-TW': '不這樣做，另一顆 CPU 的 ISR 可能在本 CPU 持有鎖時也拿到同一把鎖',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The handler preempts the holder on the same CPU and waits for the lock, but the holder cannot run again until the handler returns: a deadlock. Masking local interrupts while holding the lock prevents it.',
      'zh-TW':
        '處理常式在同一個 CPU 上打斷持鎖者並等待鎖，但持鎖者要等處理常式返回才能繼續執行，形成死結（deadlock）。持鎖期間遮蔽本機中斷即可避免。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In a futex-based mutex, why does `futex(addr, FUTEX_WAIT, 2)` pass the expected value 2?',
      'zh-TW':
        '在以 futex 實作的互斥鎖（mutex）中，`futex(addr, FUTEX_WAIT, 2)` 為什麼要傳入預期值 2？',
    },
    options: [
      {
        en: 'The kernel stores 2 in the lock word so the owner knows to call `FUTEX_WAKE` on unlock',
        'zh-TW': '核心把 2 寫進鎖的字組，讓持有者解鎖時知道要呼叫 `FUTEX_WAKE`',
      },
      {
        en: 'The kernel sleeps only if the word is still 2, so an unlock that already happened is not missed',
        'zh-TW': '核心只在值仍為 2 時才讓它睡，已經發生的解鎖就不會被漏掉',
      },
      { en: 'It selects which CPU the waiter sleeps on', 'zh-TW': '它決定等待者在哪個 CPU 上睡眠' },
      { en: 'It is the priority of the sleeping thread', 'zh-TW': '它是睡眠執行緒的優先權' },
    ],
    answer: 1,
    explanation: {
      en: 'Between the failed CAS (compare-and-swap) and the sleep, the owner may unlock and call `FUTEX_WAKE` before anyone is queued. The value check makes the "compare and sleep" step atomic with respect to wakers, so that wakeup cannot be lost.',
      'zh-TW':
        '在 CAS（compare-and-swap，比較並交換）失敗與入睡之間，持有者可能已解鎖並呼叫 `FUTEX_WAKE`，那時還沒人在佇列裡。值檢查讓「比較並睡眠」對喚醒者而言是原子（atomic）的，所以不會造成喚醒遺失（lost wakeup）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does `synchronize_rcu()` wait for?',
      'zh-TW': '`synchronize_rcu()` 在等什麼？',
    },
    options: [
      {
        en: 'Every reader currently running on any CPU, whether or not it is inside a read-side section',
        'zh-TW': '所有正在任一 CPU 上執行的讀者，不論是否在讀取區段內',
      },
      { en: 'The new object to be written to disk', 'zh-TW': '新物件寫入磁碟' },
      {
        en: 'All readers that were already inside a read-side section when it was called to finish',
        'zh-TW': '呼叫當下已在讀取端臨界區內的所有讀者結束',
      },
      {
        en: 'All readers, including those that start later, to finish',
        'zh-TW': '所有讀者（包括之後才開始的）都結束',
      },
    ],
    answer: 2,
    explanation: {
      en: 'Readers that start after the pointer swap already see the new object, so only pre-existing readers can still hold the old one. When they are done (a grace period), the old object can be freed.',
      'zh-TW':
        '指標交換之後才開始的讀者看到的已是新物件，只有先前就存在的讀者可能還拿著舊物件。它們都結束（一個寬限期）後，舊物件就可以釋放。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A Windows manual-reset event is signaled while three threads wait on it. How many are released?',
      'zh-TW': 'Windows 手動重設事件被設為已發訊號時，有三個執行緒正在等它。會釋放幾個？',
    },
    options: [
      { en: 'One', 'zh-TW': '一個' },
      { en: 'Two', 'zh-TW': '兩個' },
      {
        en: 'All three, and it stays signaled until reset',
        'zh-TW': '三個全部，而且事件會保持已發訊號直到被重設',
      },
      {
        en: 'None until a fourth thread calls `ReleaseMutex`',
        'zh-TW': '一個都不會，要等第四個執行緒呼叫 `ReleaseMutex`',
      },
    ],
    answer: 2,
    explanation: {
      en: 'A manual-reset (notification) event releases every waiter and remains signaled. An auto-reset (synchronization) event would release just one and then become nonsignaled again.',
      'zh-TW':
        '手動重設（通知）事件會釋放所有等待者並保持已發訊號；自動重設（同步）事件則只釋放一個，然後變回未發訊號。',
    },
  },
];

export default quiz;
