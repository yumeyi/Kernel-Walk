import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'n.init':
      'Three threads each want to enter the critical section twice. Choose which one executes its next step.',
    'n.lockAcquire':
      '{who} runs {fn}() on {var}: it read 0 and wrote 1 in one indivisible step, so {who} now holds the lock.',
    'n.lockSpin':
      '{who} runs {fn}() on {var}: the old value was 1, so the lock is taken and {who} spins. Nothing changes.',
    'n.lockAcquireBool':
      '{who} runs {fn}() on {var}: it read false and wrote true in one indivisible step, so {who} now holds the lock.',
    'n.lockSpinBool':
      '{who} runs {fn}() on {var}: the old value was true, so the lock is taken and {who} spins. Nothing changes.',
    'n.spinTurn':
      '{who} checks {var} = {v}, still waiting for ticket {mine}, and spins. Nothing changes.',
    'n.spinWhile': '{who} reads {var} = {v} and spins until it becomes 0. Nothing changes.',
    'n.store': '{who}: {var} = {v}.',
    'n.storeEnterCs':
      '{who} writes {var} = {v}: that was the last line of its entry section, so {who} is now in the critical section.',
    'n.storeViolation':
      '{who} writes {var} = {v} and so enters the critical section while {other} is already inside: mutual exclusion is violated!',
    'n.ticket': '{who} takes ticket {v} (fetch_and_add on {var}).',
    'n.turnPass': '{who} checks {var} = {v}: it can go ahead.',
    'n.add': '{who}: {var} is now {v}; the next ticket holder may enter.',
    'n.work': '{who} leaves the critical section.',
    'n.done': '{who} has finished both rounds. Nothing changes.',
    'scenario.label': 'Lock',
    'scenario.broken': 'Test, then set (broken)',
    'scenario.tas': 'test-and-set',
    'scenario.swap': 'swap',
    'scenario.cas': 'compare-and-swap',
    'scenario.ticket': 'Ticket lock (fetch-and-add)',
    'vars.title': 'Shared variables',
    'thread.state.ok': 'runnable',
    'thread.state.done': 'finished',
    'thread.state.spin': 'spinning',
    'thread.state.cs': 'in critical section',
    'thread.step': 'Step {who}',
    'thread.finished': 'finished',
    'thread.round': 'Round {n} of {max}',
    'thread.ticket': 'my = {n}',
    'stat.overtakes': 'Entries by other threads while T1 was spinning: {n}',
    'banner.violation':
      'Mutual exclusion violated: two threads entered the critical section at once.',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'panel.verify': 'Verifier',
    'verify.intro':
      'All interleavings of the three threads, explored automatically ({states} reachable states; a state also records which threads are spinning and the bookkeeping counters, so the number is larger than a count of shared variables alone).',
    'verify.exclusion': 'Mutual exclusion',
    'verify.holds': 'holds in every schedule',
    'verify.broken': 'broken by some schedule',
    'verify.show': 'Show a schedule that breaks it',
    'verify.overtakes': 'Most entries by others while T1 spins: {n}',
    'verify.overtakesHint':
      'A spin lock without a queue can let the same threads win again and again: bounded waiting is not guaranteed. A ticket lock caps the number at 2 (the threads that hold earlier tickets). Here each thread enters only twice, so a lock without a queue (test-and-set, swap or CAS) tops out at 3; with more rounds that number can grow without bound.',
  },
  'zh-TW': {
    'n.init': '三個執行緒各想進入臨界區兩次。請選擇由哪一個執行下一步。',
    'n.lockAcquire':
      '{who} 對 {var} 執行 {fn}()：在一個不可分割的步驟中讀到 0、寫入 1，所以 {who} 現在持有鎖。',
    'n.lockSpin':
      '{who} 對 {var} 執行 {fn}()：舊值是 1，表示鎖已被拿走，{who} 繼續自旋。狀態沒有改變。',
    'n.lockAcquireBool':
      '{who} 對 {var} 執行 {fn}()：在一個不可分割的步驟中讀到 false、寫入 true，所以 {who} 現在持有鎖。',
    'n.lockSpinBool':
      '{who} 對 {var} 執行 {fn}()：舊值是 true，表示鎖已被拿走，{who} 繼續自旋。狀態沒有改變。',
    'n.spinTurn': '{who} 檢查 {var} = {v}，還在等自己的票號 {mine}，繼續自旋。狀態沒有改變。',
    'n.spinWhile': '{who} 讀到 {var} = {v}，持續自旋直到它變成 0。狀態沒有改變。',
    'n.store': '{who}：{var} = {v}。',
    'n.storeEnterCs': '{who} 寫入 {var} = {v}：這是進入區的最後一行，所以 {who} 現在進入了臨界區。',
    'n.storeViolation':
      '{who} 寫入 {var} = {v}，於是在 {other} 已經位於臨界區時也進入了臨界區：互斥被破壞了！',
    'n.ticket': '{who} 取得票號 {v}（對 {var} 做 fetch_and_add）。',
    'n.turnPass': '{who} 檢查 {var} = {v}：可以進行了。',
    'n.add': '{who}：{var} 現在是 {v}；下一個票號的持有者可以進入。',
    'n.work': '{who} 離開臨界區。',
    'n.done': '{who} 已經完成兩個回合，狀態沒有改變。',
    'scenario.label': '鎖',
    'scenario.broken': '先檢查再設定（錯誤）',
    'scenario.tas': 'test-and-set',
    'scenario.swap': 'swap',
    'scenario.cas': 'compare-and-swap',
    'scenario.ticket': '票號鎖（fetch-and-add）',
    'vars.title': '共用變數',
    'thread.state.ok': '可執行',
    'thread.state.done': '已完成',
    'thread.state.spin': '自旋中',
    'thread.state.cs': '在臨界區內',
    'thread.step': '執行 {who} 一步',
    'thread.finished': '已完成',
    'thread.round': '第 {n} 回合，共 {max} 回合',
    'thread.ticket': 'my = {n}',
    'stat.overtakes': 'T1 自旋期間，其他執行緒進入臨界區的次數：{n}',
    'banner.violation': '互斥條件曾被破壞：有兩個執行緒同時進入過臨界區。',
    'act.undo': '復原',
    'act.clear': '清除',
    'panel.verify': '驗證器',
    'verify.intro':
      '自動探索三個執行緒所有的交錯方式（共 {states} 個可到達狀態；狀態也記錄哪些執行緒正在自旋，以及統計用的計數器，所以比只算共用變數時多）。',
    'verify.exclusion': '互斥',
    'verify.holds': '在每種排程下都成立',
    'verify.broken': '某些排程會破壞它',
    'verify.show': '顯示會破壞它的排程',
    'verify.overtakes': 'T1 自旋期間，其他執行緒最多進入的次數：{n}',
    'verify.overtakesHint':
      '沒有佇列的自旋鎖可能讓同樣的執行緒一再搶贏：不保證有限等待。票號鎖把這個數字限制在 2 以內（持有較早票號的執行緒）。這裡每個執行緒只進入兩次，所以沒有佇列的鎖（test-and-set、swap 或 CAS）最多是 3；回合數增加時，這個數字可以無限增長。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
