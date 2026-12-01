import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'scenario.label': 'Example',
    'scenario.basic': 'Create & join',
    'scenario.bug': 'Bug: passing &i',
    'scenario.fix': 'Fix: one argument each',
    'scenario.detach': 'Detach',
    'phase.title': 'Life cycle',
    'phase.start': 'Start',
    'phase.create': 'pthread_create',
    'phase.run': 'Thread runs',
    'phase.join': 'pthread_join',
    'phase.exit': 'Exit',
    'main.title': 'main thread',
    'main.running': 'running',
    'main.joining': 'blocked in pthread_join({t})',
    'main.exited': 'returned — process ended',
    'workers.title': 'Worker threads',
    'worker.none': 'not created yet',
    'worker.ready': 'created, will run when scheduled',
    'worker.running': 'running',
    'worker.finished': 'finished — waiting to be joined',
    'worker.reaped': 'joined, resources freed',
    'worker.detached': 'detached — runs on its own',
    'worker.killed': 'killed when the process exited',
    'worker.arg': 'arg',
    'worker.sees': 'read',
    'worker.returns': 'returned',
    'mem.title': 'Main’s variables',
    'mem.i': 'int i',
    'mem.slot': 'int slot[3]',
    'mem.none': '—',
    'out.title': 'Output (stdout)',
    'out.empty': '(nothing printed yet)',
    'process.alive': 'process running',
    'process.dead': 'process ended',
    'basic.start':
      'main starts as the only thread. It will create two workers that square a number and return it.',
    'basic.create':
      'pthread_create starts worker T{n} with start routine worker() and argument {v}. It returns immediately; T{n} is now ready to run — main does not wait for it.',
    'basic.join':
      'main calls pthread_join(T0): it blocks until T0 ends. Meanwhile both workers run, possibly on different cores.',
    'basic.compute':
      'T{n} reads its argument ({v}) and returns {v} × {v} = {r}. The value is kept in the finished thread until someone joins it.',
    'basic.joined':
      'pthread_join returns T0’s value {r} through its second argument, and the thread’s resources are released. main prints it.',
    'basic.joinNow':
      'T1 had already finished, so pthread_join(T1) does not block: it just collects {r} and frees T1.',
    'basic.exit':
      'Both threads are joined; main returns, which ends the process. Every joinable thread should be joined (or detached) — otherwise it leaks until the process exits.',
    'bug.start':
      'The bug: main will pass &i — the address of its own loop variable — to every thread. Watch what the threads see.',
    'bug.loop': 'main’s loop variable i is now {i}.',
    'bug.create':
      'pthread_create(…, &i): T{n} receives a POINTER to main’s i (currently {i}), not a copy of the value. It has not read it yet.',
    'bug.loopEnd':
      'The loop ends with i = 3. In this run none of the threads has started yet. On a real machine they often start sooner; that is exactly what makes the outcome unpredictable.',
    'bug.join':
      'main blocks in pthread_join and the threads finally run. Which value they see depends on timing; this run shows the extreme case where they all start late.',
    'bug.read':
      'T{n} reads *arg — main’s i, which is now {v} — and prints “thread {v}”. It ends, and main’s pthread_join(T{n}) returns.',
    'bug.end':
      'Output of this run: “thread 3” three times. Real runs print mixtures such as 1 2 3, 2 2 3 or 3 3 3, different each time, because all three threads share one variable that main keeps changing. This is a data race, which C11 makes undefined behavior (and a dangling pointer if the loop variable had gone out of scope).',
    'fix.start':
      'The fix: give each thread its own argument that lives until the thread has read it — here an array slot[], one element per thread.',
    'fix.slot': 'main stores slot[{i}] = {i} before creating thread T{i}.',
    'fix.create':
      'pthread_create(…, &slot[{n}]): T{n} receives a pointer to ITS OWN element. Changing i later does not affect it.',
    'fix.loopEnd':
      'The loop ends; its variable i is gone (it was local to the loop), and the slots still hold 0, 1, 2.',
    'fix.join': 'main blocks in pthread_join while the threads run.',
    'fix.read':
      'T{n} reads its own slot: {v}, and prints “thread {v}”; it ends, and main’s pthread_join(T{n}) returns. (The order of the three lines can differ from run to run.)',
    'fix.end':
      'Each thread printed its own number. The array lives in main’s frame, so main must join the threads before it returns — otherwise slot[] would vanish under them. Alternatives: malloc a struct per thread, or pass a small integer by value cast through intptr_t.',
    'detach.start': 'main will start a slow worker, detach it, and finish right away.',
    'detach.create': 'pthread_create starts T0, which sleeps for a second before printing.',
    'detach.detach':
      'pthread_detach(T0): T0 can no longer be joined, and its resources are freed automatically when it ends. Use this for fire-and-forget threads.',
    'detach.print': 'main prints its own message. T0 is still sleeping.',
    'detach.exit':
      'main returns, which calls exit(): the whole process ends and T0 is killed before it can print. A detached thread does not keep the process alive.',
    'detach.fix':
      'To let T0 finish, main should end with pthread_exit(NULL) instead of return: only the main THREAD ends, and the process continues until the last thread is done.',
  },
  'zh-TW': {
    'scenario.label': '範例',
    'scenario.basic': '建立與等待',
    'scenario.bug': '錯誤：傳 &i',
    'scenario.fix': '修正：各自的參數',
    'scenario.detach': '分離',
    'phase.title': '生命週期',
    'phase.start': '開始',
    'phase.create': 'pthread_create',
    'phase.run': '執行緒執行',
    'phase.join': 'pthread_join',
    'phase.exit': '結束',
    'main.title': 'main 執行緒',
    'main.running': '執行中',
    'main.joining': '阻塞在 pthread_join({t})',
    'main.exited': '已返回，行程結束',
    'workers.title': '工作執行緒',
    'worker.none': '尚未建立',
    'worker.ready': '已建立，等待被排程',
    'worker.running': '執行中',
    'worker.finished': '已結束，等待被 join',
    'worker.reaped': '已 join，資源已釋放',
    'worker.detached': '已分離，自行執行',
    'worker.killed': '行程結束時被終止',
    'worker.arg': '參數',
    'worker.sees': '讀到',
    'worker.returns': '回傳',
    'mem.title': 'main 的變數',
    'mem.i': 'int i',
    'mem.slot': 'int slot[3]',
    'mem.none': '—',
    'out.title': '輸出（stdout）',
    'out.empty': '（還沒有輸出）',
    'process.alive': '行程執行中',
    'process.dead': '行程已結束',
    'basic.start': 'main 起初是唯一的執行緒。它會建立兩個工作執行緒，各自計算平方並回傳。',
    'basic.create':
      'pthread_create 以起始函式 worker() 與參數 {v} 啟動工作執行緒 T{n}。它立刻返回；T{n} 現在已就緒，等著被排程，main 並不會等它。',
    'basic.join':
      'main 呼叫 pthread_join(T0)：阻塞到 T0 結束為止。這段時間兩個工作執行緒都在跑，可能分別在不同 CPU 核心上。',
    'basic.compute':
      'T{n} 讀取參數（{v}），回傳 {v} × {v} = {r}。這個值會保存在已結束的執行緒中，直到有人 join 它。',
    'basic.joined':
      'pthread_join 透過第二個參數交出 T0 的回傳值 {r}，並釋放該執行緒的資源。main 把它印出來。',
    'basic.joinNow': 'T1 早已結束，所以 pthread_join(T1) 不會阻塞：它直接取走 {r} 並釋放 T1。',
    'basic.exit':
      '兩個執行緒都已 join；main 返回，行程結束。每個可 join 的執行緒都應該被 join（或被分離），否則在行程結束前都會占著資源。',
    'bug.start':
      '錯誤示範：main 會把 &i（自己迴圈變數的位址）傳給每個執行緒。看看這些執行緒讀到什麼。',
    'bug.loop': 'main 的迴圈變數 i 現在是 {i}。',
    'bug.create':
      'pthread_create(…, &i)：T{n} 拿到的是指向 main 的 i（目前是 {i}）的「指標」，不是值的副本。它還沒有去讀。',
    'bug.loopEnd':
      '迴圈結束時 i = 3。在這次執行中，三個執行緒都還沒開始。在真實機器上它們常常更早就開始，這正是結果無法預測的原因。',
    'bug.join':
      'main 阻塞在 pthread_join，執行緒終於開始執行。它們看到什麼值取決於時序；這次執行呈現的是它們全都很晚才開始的極端情況。',
    'bug.read':
      'T{n} 讀取 *arg，也就是 main 的 i，現在是 {v}，於是印出「thread {v}」。它結束後，main 的 pthread_join(T{n}) 隨即返回。',
    'bug.end':
      '這次執行的輸出是三行「thread 3」。實際執行會印出 1 2 3、2 2 3 或 3 3 3 這類組合，每次都可能不同，因為三個執行緒共用同一個變數，而 main 一直在改它。這是資料競爭，在 C11 中本身就是未定義行為（若迴圈變數已超出作用域，還會變成懸空指標）。',
    'fix.start':
      '修正：給每個執行緒各自的參數，而且它要活到執行緒讀完為止，這裡用陣列 slot[]，每個執行緒一個元素。',
    'fix.slot': 'main 在建立執行緒 T{i} 之前先寫入 slot[{i}] = {i}。',
    'fix.create':
      'pthread_create(…, &slot[{n}])：T{n} 拿到指向「自己那個元素」的指標。之後 i 再怎麼變都不影響它。',
    'fix.loopEnd': '迴圈結束；它的變數 i 已不存在（只屬於迴圈），slot 裡仍然是 0、1、2。',
    'fix.join': 'main 阻塞在 pthread_join，執行緒開始執行。',
    'fix.read':
      'T{n} 讀取自己的 slot：{v}，並印出「thread {v}」；它結束後，main 的 pthread_join(T{n}) 隨即返回。（三行的順序每次執行可能不同。）',
    'fix.end':
      '每個執行緒都印出自己的編號。陣列位於 main 的 stack frame 中，所以 main 必須先 join 才能返回，否則 slot[] 會在執行緒底下消失。其他做法：為每個執行緒 malloc 一個結構，或把小整數以值傳遞（透過 intptr_t 轉型）。',
    'detach.start': 'main 會啟動一個很慢的工作執行緒，把它分離，然後立刻結束。',
    'detach.create': 'pthread_create 啟動 T0，它會先睡一秒再印出訊息。',
    'detach.detach':
      'pthread_detach(T0)：T0 之後不能再被 join，結束時資源會自動釋放。適合「丟了就不管」的執行緒。',
    'detach.print': 'main 印出自己的訊息。T0 還在睡覺。',
    'detach.exit':
      'main 返回，也就是呼叫 exit()：整個行程結束，T0 在能印出任何東西之前就被終止。分離的執行緒不會讓行程繼續活著。',
    'detach.fix':
      '想讓 T0 做完，main 應該用 pthread_exit(NULL) 結尾而不是 return：只有 main「執行緒」結束，行程會一直活到最後一個執行緒結束。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
