import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'Three new processes exist: they have been created but not yet admitted to the pool of runnable processes. Pick a process and an event; only legal transitions are accepted.',
    'ok.admit':
      '{proc} is admitted: new → ready. It joins the ready queue and may now compete for the CPU.',
    'ok.dispatch':
      '{proc} is dispatched: ready → running. The dispatcher gives it the CPU (a context switch).',
    'ok.interrupt':
      '{proc} is preempted by the timer interrupt: running → ready. It goes back to the ready queue and another process may run.',
    'ok.ioWait':
      '{proc} requests I/O (or waits for an event): running → waiting. The CPU is free for someone else.',
    'ok.ioDone':
      'The I/O for {proc} completes: it does NOT go straight to the CPU — it becomes ready (or ready-suspended if it was swapped out) and must be dispatched again.',
    'ok.exit':
      '{proc} finishes: running → terminated. The OS reclaims its resources and keeps a small record until the parent collects the exit status.',
    'ok.swapOut':
      '{proc} is swapped out to disk to free memory: {from} → {to}. It still exists but takes no RAM.',
    'ok.swapIn': '{proc} is swapped back into memory: {from} → {to}.',
    'no.cpuBusy':
      'Refused: another process is already running and this machine has one CPU. Interrupt it, block it or let it exit first.',
    'no.admit':
      'Refused: only a new process can be admitted. {proc} has already been admitted (or has finished).',
    'no.dispatch':
      'Refused: only a ready process can be dispatched. A waiting process must wait for its I/O to complete and become ready; a suspended one must be swapped in; a new one must be admitted first.',
    'no.interrupt':
      'Refused: only the running process can be interrupted — a timer takes the CPU away from whoever holds it.',
    'no.ioWait':
      'Refused: only the running process can start waiting for I/O, because only it is executing instructions.',
    'no.ioDone': 'Refused: {proc} is not waiting for anything, so there is no I/O to complete.',
    'no.exit':
      'Refused: only the running process can execute exit(). A process that is not running cannot make a system call.',
    'no.swapOut':
      'Refused: in this model only a ready or waiting process is swapped out. The running process is using the CPU right now (some textbooks also draw Running → Ready, suspended; this demo leaves it out); new and terminated ones have nothing in memory to swap.',
    'no.swapOutAgain': 'Refused: {proc} is already swapped out; its memory is on disk.',
    'no.swapIn': 'Refused: only a suspended process can be swapped in.',
    'proc.title': '{proc}',
    'diagram.label': 'Process state diagram',
    'state.new': 'New',
    'state.ready': 'Ready',
    'state.running': 'Running',
    'state.waiting': 'Waiting',
    'state.readySusp': 'Ready, suspended',
    'state.blockedSusp': 'Blocked, suspended',
    'state.terminated': 'Terminated',
    'state.new.d': 'being created',
    'state.ready.d': 'in memory, waiting for the CPU',
    'state.running.d': 'executing on the CPU',
    'state.waiting.d': 'in memory, waiting for an event',
    'state.readySusp.d': 'swapped out, would be ready',
    'state.blockedSusp.d': 'swapped out, still waiting',
    'state.terminated.d': 'finished',
    'event.admit': 'admit',
    'event.dispatch': 'dispatch',
    'event.interrupt': 'interrupt (timeout)',
    'event.ioWait': 'I/O wait',
    'event.ioDone': 'I/O done',
    'event.exit': 'exit',
    'event.swapOut': 'swap out',
    'event.swapIn': 'swap in',
    'cpu.title': 'CPU',
    'cpu.idle': 'idle',
    'in.proc': 'Process',
    'in.event': 'Event',
    'stat.accepted': 'Accepted',
    'stat.refused': 'Refused',
    'state.was': 'was {s}',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
    'panel.table': 'Transition table',
    'tbl.event': 'Event',
    'tbl.from': 'From',
    'tbl.to': 'To',
    'legal.title': 'Legal events for {proc} now',
    'legal.none': 'none',
  },
  'zh-TW': {
    'step.init':
      '有三個新建立的行程：它們已被建立，但還沒有被接納進可執行行程的集合。選擇一個行程與一個事件；只有合法的轉換才會被接受。',
    'ok.admit': '{proc} 被接納：new → ready。它加入就緒佇列，現在可以競爭 CPU。',
    'ok.dispatch': '{proc} 被派送：ready → running。派送器把 CPU 交給它（一次 context switch）。',
    'ok.interrupt': '{proc} 被計時器中斷搶占：running → ready。它回到就緒佇列，其他行程可以執行。',
    'ok.ioWait': '{proc} 要求 I/O（或等待某個事件）：running → waiting。CPU 空出來給別人。',
    'ok.ioDone':
      '{proc} 的 I/O 完成：它「不會」直接回到 CPU，而是變成就緒（若已被換出則是「就緒、暫停」），必須再次被派送。',
    'ok.exit':
      '{proc} 結束：running → terminated。作業系統回收它的資源，並保留一小筆記錄，直到父行程取走結束狀態。',
    'ok.swapOut': '{proc} 被換出到磁碟以釋放記憶體：{from} → {to}。它仍然存在，但不占 RAM。',
    'ok.swapIn': '{proc} 被換回記憶體：{from} → {to}。',
    'no.cpuBusy':
      '被拒絕：已有另一個行程在執行，而這台機器只有一顆 CPU。請先中斷它、讓它阻塞或結束。',
    'no.admit': '被拒絕：只有新的行程才能被接納。{proc} 已經被接納過（或已經終止）。',
    'no.dispatch':
      '被拒絕：只有就緒的行程才能被派送。等待中的行程必須等 I/O 完成並變成 ready；被暫停的行程必須先換入；新的行程必須先被接納。',
    'no.interrupt': '被拒絕：只有執行中的行程能被中斷，計時器是從持有 CPU 的人手中把它拿走。',
    'no.ioWait': '被拒絕：只有執行中的行程能開始等待 I/O，因為只有它正在執行指令。',
    'no.ioDone': '被拒絕：{proc} 並不在等待任何東西，所以沒有 I/O 可以完成。',
    'no.exit': '被拒絕：只有執行中的行程能執行 exit()。沒有在執行的行程不能發出系統呼叫。',
    'no.swapOut':
      '被拒絕：在這個模型中，只有就緒或等待中的行程會被換出。執行中的行程此刻正在使用 CPU（有些教科書也畫了「執行 → 就緒、暫停」，本示範省略）；新的與已結束的行程在記憶體中沒有東西可換。',
    'no.swapOutAgain': '被拒絕：{proc} 已經被換出，它的記憶體已在磁碟上。',
    'no.swapIn': '被拒絕：只有被暫停的行程才能被換入。',
    'proc.title': '{proc}',
    'diagram.label': '行程狀態圖',
    'state.new': 'New（新建）',
    'state.ready': 'Ready（就緒）',
    'state.running': 'Running（執行）',
    'state.waiting': 'Waiting（等待）',
    'state.readySusp': 'Ready, suspended（就緒、暫停）',
    'state.blockedSusp': 'Blocked, suspended（阻塞、暫停）',
    'state.terminated': 'Terminated（終止）',
    'state.new.d': '正在建立',
    'state.ready.d': '在記憶體中，等待 CPU',
    'state.running.d': '正在 CPU 上執行',
    'state.waiting.d': '在記憶體中，等待某個事件',
    'state.readySusp.d': '已換出，本來是就緒',
    'state.blockedSusp.d': '已換出，仍在等待',
    'state.terminated.d': '已完成',
    'event.admit': 'admit（接納）',
    'event.dispatch': 'dispatch（派送）',
    'event.interrupt': 'interrupt（逾時）',
    'event.ioWait': 'I/O 等待',
    'event.ioDone': 'I/O 完成',
    'event.exit': 'exit（結束）',
    'event.swapOut': 'swap out（換出）',
    'event.swapIn': 'swap in（換入）',
    'cpu.title': 'CPU',
    'cpu.idle': '閒置',
    'in.proc': '行程',
    'in.event': '事件',
    'stat.accepted': '已接受',
    'stat.refused': '已拒絕',
    'state.was': '原為 {s}',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後繼續。',
    'panel.table': '轉換表',
    'tbl.event': '事件',
    'tbl.from': '從',
    'tbl.to': '到',
    'legal.title': '{proc} 現在合法的事件',
    'legal.none': '沒有',
  },
});

export type StringKey = keyof (typeof strings)['en'];
