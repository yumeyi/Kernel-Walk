import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'model.label': 'Threading model',
    'model.manyToOne': 'Many-to-one',
    'model.oneToOne': 'One-to-one',
    'model.manyToMany': 'Many-to-many',
    'model.twoLevel': 'Two-level',
    'model.manyToOne.desc':
      'All user threads share ONE kernel thread. Switching is cheap (library only), but one blocking system call stops the whole process and only one core is ever used.',
    'model.oneToOne.desc':
      'Every user thread has its own kernel thread (Linux, Windows, macOS). A blocking call stops only that thread and threads run in parallel — at the cost of one kernel thread each.',
    'model.manyToMany.desc':
      'Many user threads are multiplexed over a smaller pool of kernel threads. Parallel, and cheap to create threads — but when every pool thread is blocked in a system call, the rest must wait.',
    'model.twoLevel.desc':
      'Like many-to-many, but a “bound” user thread gets its own kernel thread, so important threads never wait for a pool thread.',
    'state.waiting': 'waiting for a kernel thread',
    'state.queued': 'ready for a core',
    'state.running': 'running',
    'state.blocked': 'in system call',
    'state.done': 'finished',
    'row.user': 'User threads',
    'row.kernel': 'Kernel threads',
    'row.cores': 'Cores',
    'row.idle': 'idle',
    'row.free': 'free',
    'chip.burst': 'burst {n}/{m}, {left} left',
    'chip.on': 'on {k}',
    'timeline.title': 'What each user thread did, tick by tick',
    'timeline.label': 'Timeline of states per user thread',
    'm.time': 'Total time',
    'm.util': 'Core utilization',
    'm.stall': 'Idle-core ticks with a stuck thread',
    'm.peak': 'Peak parallelism',
    'm.ticks': '{n} ticks',
    'm.ticks.one': '{n} tick',
    'm.stallHint':
      'Ticks in which a core sat idle although a thread was waiting for a kernel thread.',
    'panel.compare': 'Compare models',
    'cmp.model': 'Model',
    'cmp.time': 'Time',
    'cmp.util': 'Util.',
    'cmp.stall': 'Stall',
    'cmp.note':
      'The same threads and cores run under all four models (the pool size and bound flags above apply to many-to-many and two-level).',
    'cmp.truncated': '(cut off)',
    'in.presets': 'Examples',
    'in.cores': 'Cores',
    'in.pool': 'Pool kernel threads (many-to-many / two-level)',
    'in.threads': 'User threads',
    'in.add': 'Add thread',
    'in.remove': 'Remove',
    'in.removeOf': 'Remove T{i}',
    'in.bound': 'bound',
    'in.program': 'Program of T{i} (C = compute, I = blocking system call)',
    'in.invalid':
      'Use e.g. “C3 I4 C2”: up to {max} bursts, each a letter C or I followed by 1–9 ticks.',
    'in.hint':
      'Each thread alternates compute bursts (C) and blocking system calls (I) such as read(). Adjacent bursts of the same kind are merged, up to 9 units.',
    'init.manyToOne':
      '{n} user threads are all mapped onto one kernel thread (a {cores}-core CPU, but only one kernel thread can ever run).',
    'init.manyToOne.one':
      'The single user thread is mapped onto one kernel thread (a {cores}-core CPU, but only one kernel thread can ever run).',
    'init.oneToOne':
      '{n} user threads will get {k} kernel threads, one each; the kernel schedules them on a {cores}-core CPU. The threads are paired with their kernel threads in the first step.',
    'init.oneToOne.one':
      'The single user thread will get its own kernel thread; the kernel schedules it on a {cores}-core CPU. The thread is paired with its kernel thread in the first step.',
    'init.manyToMany':
      '{n} user threads are multiplexed over a kernel-thread pool of size {k}; the kernel schedules the pool on a {cores}-core CPU.',
    'init.manyToMany.one':
      'The single user thread runs on a kernel-thread pool of size {k}; the kernel schedules the pool on a {cores}-core CPU.',
    'init.twoLevel':
      'Bound user threads get their own kernel thread; the others share a pool. Kernel threads in total: {k}, on a {cores}-core CPU.',
    'tick.run': 't = {from}–{t}: {ids} computing (each on its own core).',
    'tick.runSingle': 't = {from}–{t}: {ids} computing on a core.',
    'tick.dispatch': 't = {from}–{t}: free kernel threads pick up the waiting user threads {ids}.',
    'tick.dispatchOne':
      't = {from}–{t}: a free kernel thread picks up the waiting user thread {ids}.',
    'tick.dispRun': '{ids} get a core in the same tick and start computing.',
    'tick.dispRunOne': '{ids} gets a core in the same tick and starts computing.',
    'tick.dispWait': '{ids} wait for a free core.',
    'tick.dispWaitOne': '{ids} waits for a free core.',
    'tick.block':
      't = {from}–{t}: T{id} enters a blocking system call. Its kernel thread K{klt} sleeps in the kernel; nobody else is affected.',
    'tick.blockStall':
      't = {from}–{t}: T{id} enters a blocking system call, so its kernel thread K{klt} sleeps too — no kernel thread is left for {ids}, which must wait for one to free up, whether or not a core is idle.',
    'tick.blockMany':
      't = {from}–{t}: {blocked} enter blocking system calls. Their kernel threads {klts} sleep in the kernel; nobody else is affected.',
    'tick.blockStallMany':
      't = {from}–{t}: {blocked} enter blocking system calls, which put kernel threads {klts} to sleep as well — no kernel thread is left for {ids}, which must wait for one to free up, whether or not a core is idle.',
    'tick.alsoBlock':
      '{ids} also enters a blocking system call; its own kernel thread {klts} sleeps, affecting no one else.',
    'tick.alsoBlockMany':
      '{ids} also enter blocking system calls; their own kernel threads {klts} sleep, affecting no one else.',
    'tick.wake': 't = {from}–{t}: the system call of {ids} returns; it needs a core again.',
    'tick.wakeMany': 't = {from}–{t}: the system calls of {ids} return; they need cores again.',
    'tick.done': 't = {from}–{t}: {ids} finished; its kernel thread becomes free.',
    'tick.alsoDone': 'In the same tick {ids} finished and freed its kernel thread.',
    'tick.alsoDoneMany': 'In the same tick {ids} finished and freed their kernel threads.',
    'tick.alsoWoke': 'In the same tick the system call of {ids} returned; it needs a core again.',
    'tick.alsoWokeMany':
      'In the same tick the system calls of {ids} returned; they need cores again.',
    'tick.doneMany': 't = {from}–{t}: {ids} finished; their kernel threads become free.',
    'tick.idle':
      't = {from}–{t}: no user thread is ready to compute — the ones still working are blocked in system calls — so all cores are idle.',
    'tick.idleStuck':
      't = {from}–{t}: {ids} could compute, but the kernel threads they can use, {klts}, are all asleep inside blocking system calls — so all cores are idle.',
    'tick.idleStuckOne':
      't = {from}–{t}: {ids} could compute, but the kernel threads it can use, {klts}, are all asleep inside blocking system calls — so all cores are idle.',
    'tick.idleStuckK1':
      't = {from}–{t}: {ids} could compute, but the only kernel thread they can use, K{klt}, is asleep inside a blocking system call — so all cores are idle.',
    'tick.idleStuckOneK1':
      't = {from}–{t}: {ids} could compute, but the only kernel thread it can use, K{klt}, is asleep inside a blocking system call — so all cores are idle.',
    end: 'Finished at t = {t}; the cores were busy {util}% of the time.',
    'end.truncated': 'Stopped at the simulation limit (t = {t}); the run was cut off.',
  },
  'zh-TW': {
    'model.label': '執行緒模型',
    'model.manyToOne': '多對一',
    'model.oneToOne': '一對一',
    'model.manyToMany': '多對多',
    'model.twoLevel': '雙層',
    'model.manyToOne.desc':
      '所有使用者執行緒共用「一個」核心執行緒。切換便宜（只是函式庫），但一個阻塞式系統呼叫就會讓整個行程停住，而且永遠只能用到一個 CPU 核心。',
    'model.oneToOne.desc':
      '每個使用者執行緒各有一個核心執行緒（Linux、Windows、macOS）。阻塞只會停住那個執行緒，且執行緒能平行執行，代價是每個執行緒都要一個核心執行緒。',
    'model.manyToMany.desc':
      '許多使用者執行緒多工使用較少的核心執行緒池。可平行，建立執行緒也便宜；但當池中所有核心執行緒都卡在系統呼叫裡，其餘執行緒只能等。',
    'model.twoLevel.desc':
      '與多對多相似，但「綁定」的使用者執行緒會有專屬的核心執行緒，所以重要的執行緒不必排隊等池中的核心執行緒。',
    'state.waiting': '等待核心執行緒',
    'state.queued': '等待 CPU 核心',
    'state.running': '執行中',
    'state.blocked': '系統呼叫中',
    'state.done': '已結束',
    'row.user': '使用者執行緒',
    'row.kernel': '核心執行緒',
    'row.cores': 'CPU 核心',
    'row.idle': '閒置',
    'row.free': '空閒',
    'chip.burst': '第 {n}/{m} 段，剩 {left}',
    'chip.on': '在 {k} 上',
    'timeline.title': '每個使用者執行緒逐單位時間的狀態',
    'timeline.label': '各使用者執行緒的狀態時間軸',
    'm.time': '總時間',
    'm.util': 'CPU 核心使用率',
    'm.stall': 'CPU 核心閒置但有執行緒被卡住的時間',
    'm.peak': '最大平行度',
    'm.ticks': '{n} 單位',
    'm.stallHint': 'CPU 核心閒置、卻有執行緒因為沒有核心執行緒可用而等待的時間單位數。',
    'panel.compare': '比較模型',
    'cmp.model': '模型',
    'cmp.time': '時間',
    'cmp.util': '使用率',
    'cmp.stall': '卡住',
    'cmp.note':
      '相同的執行緒與 CPU 核心在四種模型下各跑一次（上方的池大小與綁定設定適用於多對多與雙層）。',
    'cmp.truncated': '（被截斷）',
    'in.presets': '範例',
    'in.cores': 'CPU 核心數',
    'in.pool': '池中的核心執行緒數（多對多／雙層）',
    'in.threads': '使用者執行緒',
    'in.add': '新增執行緒',
    'in.remove': '移除',
    'in.removeOf': '移除 T{i}',
    'in.bound': '綁定',
    'in.program': 'T{i} 的程式（C = 運算、I = 阻塞式系統呼叫）',
    'in.invalid': '請輸入如「C3 I4 C2」：最多 {max} 段，每段是字母 C 或 I 加上 1–9 個單位時間。',
    'in.hint':
      '每個執行緒交替進行運算（C）與阻塞式系統呼叫（I，例如 read()）。相鄰的同類段落會合併，上限 9 單位。',
    'init.manyToOne':
      '{n} 個使用者執行緒全部對應到一個核心執行緒（有 {cores} 個 CPU 核心，但永遠只有一個核心執行緒能執行）。',
    'init.oneToOne':
      '{n} 個使用者執行緒將各自對應一個核心執行緒，共 {k} 個；核心把它們排程到 {cores} 個 CPU 核心上。下一步才把它們配對起來。',
    'init.manyToMany':
      '{n} 個使用者執行緒多工使用一個由 {k} 個核心執行緒組成的池；核心把這些核心執行緒排程到 {cores} 個 CPU 核心上。',
    'init.twoLevel':
      '被綁定的使用者執行緒各有自己的核心執行緒，其餘的共用一個池；共 {k} 個核心執行緒，跑在 {cores} 個 CPU 核心上。',
    'tick.run': 't = {from}–{t}：{ids} 正在運算（各自在一個 CPU 核心上）。',
    'tick.runSingle': 't = {from}–{t}：{ids} 正在一個 CPU 核心上運算。',
    'tick.dispatch': 't = {from}–{t}：空閒的核心執行緒接手等待中的使用者執行緒 {ids}。',
    'tick.dispatchOne': 't = {from}–{t}：一個空閒的核心執行緒接手等待中的使用者執行緒 {ids}。',
    'tick.dispRun': '{ids} 在同一個單位時間就拿到 CPU 核心，開始運算。',
    'tick.dispRunOne': '{ids} 在同一個單位時間就拿到 CPU 核心，開始運算。',
    'tick.dispWait': '{ids} 要等 CPU 核心空出來。',
    'tick.dispWaitOne': '{ids} 要等 CPU 核心空出來。',
    'tick.block':
      't = {from}–{t}：T{id} 進入阻塞式系統呼叫，它的核心執行緒 K{klt} 在核心裡睡眠；其他執行緒不受影響。',
    'tick.blockStall':
      't = {from}–{t}：T{id} 進入阻塞式系統呼叫，所以它的核心執行緒 K{klt} 也跟著睡眠，沒有核心執行緒可給 {ids} 用，不論 CPU 核心是否閒置，都只能等核心執行緒空出來。',
    'tick.blockMany':
      't = {from}–{t}：{blocked} 進入阻塞式系統呼叫，它們的核心執行緒 {klts} 在核心裡睡眠；其他執行緒不受影響。',
    'tick.blockStallMany':
      't = {from}–{t}：{blocked} 進入阻塞式系統呼叫，所以核心執行緒 {klts} 也跟著睡眠，沒有核心執行緒可給 {ids} 用，不論 CPU 核心是否閒置，都只能等核心執行緒空出來。',
    'tick.alsoBlock':
      '{ids} 也進入阻塞式系統呼叫，睡眠的是它自己專屬的核心執行緒 {klts}，不影響其他執行緒。',
    'tick.alsoBlockMany':
      '{ids} 也進入阻塞式系統呼叫，睡眠的是各自專屬的核心執行緒 {klts}，不影響其他執行緒。',
    'tick.wake': 't = {from}–{t}：{ids} 的系統呼叫返回，它又需要 CPU 核心了。',
    'tick.wakeMany': 't = {from}–{t}：{ids} 的系統呼叫返回，它們又需要 CPU 核心了。',
    'tick.done': 't = {from}–{t}：{ids} 結束，它的核心執行緒變成空閒。',
    'tick.alsoDone': '同一個單位時間中 {ids} 結束，釋出了它的核心執行緒。',
    'tick.alsoDoneMany': '同一個單位時間中 {ids} 結束，釋出了它們的核心執行緒。',
    'tick.alsoWoke': '同一個單位時間中 {ids} 的系統呼叫返回，它又需要 CPU 核心了。',
    'tick.alsoWokeMany': '同一個單位時間中 {ids} 的系統呼叫返回，它們又需要 CPU 核心了。',
    'tick.doneMany': 't = {from}–{t}：{ids} 結束，它們的核心執行緒變成空閒。',
    'tick.idle':
      't = {from}–{t}：沒有可以運算的使用者執行緒（還沒做完的都卡在系統呼叫裡），所以所有 CPU 核心都閒置。',
    'tick.idleStuck':
      't = {from}–{t}：{ids} 其實可以運算，但可用的核心執行緒 {klts} 都睡在阻塞式系統呼叫裡，所以所有 CPU 核心都閒置。',
    'tick.idleStuckOne':
      't = {from}–{t}：{ids} 其實可以運算，但可用的核心執行緒 {klts} 都睡在阻塞式系統呼叫裡，所以所有 CPU 核心都閒置。',
    'tick.idleStuckK1':
      't = {from}–{t}：{ids} 其實可以運算，但唯一可用的核心執行緒 K{klt} 睡在阻塞式系統呼叫裡，所以所有 CPU 核心都閒置。',
    'tick.idleStuckOneK1':
      't = {from}–{t}：{ids} 其實可以運算，但唯一可用的核心執行緒 K{klt} 睡在阻塞式系統呼叫裡，所以所有 CPU 核心都閒置。',
    end: '在 t = {t} 結束；CPU 核心有 {util}% 的時間在工作。',
    'end.truncated': '達到模擬上限而停止（t = {t}），執行被截斷。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
