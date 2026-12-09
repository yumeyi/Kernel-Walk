import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.default':
      'A program is running a loop and has installed no signal handling. A signal is a small notification sent to a process: synchronously by the kernel when the process’s own instruction faults, or asynchronously by a timer, a child ending, another process (`kill`) or the terminal (Ctrl-C).',
    'init.handler':
      'Another program, sigdemo.c, installs its own handler for SIGINT (a function the kernel will call when the signal arrives) and then waits for signals in pause().',
    'init.blocked':
      'A program can temporarily block a signal with its signal mask. What happens to a signal that arrives while it is blocked — and what if it arrives twice?',
    'init.kill':
      'Some signals cannot be caught, blocked or ignored. We try to protect the program from SIGKILL.',
    'def.running':
      'The program computes in a loop. It has not installed a handler for SIGINT, so SIGINT has its default action: terminate.',
    'def.press':
      'The user presses Ctrl-C. The terminal driver echoes `^C` and sends SIGINT to the foreground process group, which here holds just this process: the kernel marks it pending in the process’s PCB.',
    'def.deliver':
      'Signals are delivered when the process is about to return to user mode. The kernel finds SIGINT pending, not blocked, and with the default disposition.',
    'def.terminate':
      'The default action for SIGINT is to terminate the process. Its parent, the shell, learns through wait() that it was killed by SIGINT (`$?` becomes 130) but prints no message; only the echoed `^C` is visible.',
    'hand.install':
      'The program calls sigaction(SIGINT, handler): the disposition of SIGINT in the PCB is now “run this function”. (The signal() function does something similar but with less portable semantics.)',
    'hand.running':
      'The program reaches its main loop and sleeps in pause(), waiting for a signal.',
    'hand.press':
      'The user presses Ctrl-C: the terminal echoes `^C`, and SIGINT becomes pending for the process.',
    'hand.deliver':
      'On the way back to user mode, the kernel sees SIGINT pending. While the handler runs, SIGINT itself is blocked so the handler is not re-entered. The kernel arranges for the handler to run first, and for the original code to resume afterwards.',
    'hand.run':
      'The handler runs, interrupting the main program (here asleep in pause()). It should do very little — set a flag, write a message with an async-signal-safe call — because the interrupted code may be in the middle of something (even inside malloc or printf).',
    'hand.return':
      'The handler returns; the kernel restores the interrupted state and unblocks SIGINT. pause() then returns −1 with errno EINTR (it always does once a handler has run), and the loop condition sees got_sigint, so the loop ends. A slow call such as read() on a terminal would fail with EINTR in the same way, unless the handler was installed with SA_RESTART; pause() is never restarted.',
    'hand.again':
      'main() returns 0: instead of being killed by the default action, the program saw its flag and ended cleanly. Catching SIGINT or SIGTERM is how real programs get the chance to close files and remove temporary files first.',
    'blk.block':
      'The program blocks SIGUSR1 with sigprocmask() (it is in a critical section, say) and has a handler for it. Blocking delays delivery; it does not discard the signal.',
    'blk.send1':
      'SIGUSR1 is sent. Because it is blocked it cannot be delivered; it is recorded as pending.',
    'blk.send2':
      'The same signal is sent a second time while the first is still pending. Standard signals are NOT queued: the pending set is a bit mask, so the second one is merged with the first.',
    'blk.pending': 'The program carries on; the pending SIGUSR1 waits. Two sends, one pending bit.',
    'blk.unblock':
      'The program unblocks SIGUSR1. The kernel delivers the pending signal immediately, before sigprocmask() returns to the caller. While its handler runs, SIGUSR1 itself stays blocked, so the mask still shows it.',
    'blk.run':
      'The handler runs — once, although the signal was sent twice. Programs must not use plain signals to count events.',
    'blk.done':
      'Back in `main`, the program prints how often the handler ran: once, although SIGUSR1 was sent twice. (Real-time signals, SIGRTMIN and up, do queue.)',
    'kill.try':
      'The program tries to install a handler for SIGKILL so that it can never be terminated…',
    'kill.fail':
      'sigaction fails with EINVAL: SIGKILL and SIGSTOP can be neither caught, blocked nor ignored. This gives the administrator a way to stop almost any process (`init`, process ID 1, is protected).',
    'kill.send': '`kill -9` sends SIGKILL to the program.',
    'kill.deliver':
      'The kernel delivers it without involving the program at all: no handler, no mask can stop it.',
    'kill.dead':
      'The process is terminated immediately, with no chance to clean up. That is why SIGTERM (catchable, asks nicely) should be tried first.',
    'scenario.label': 'Scenario',
    'scenario.default': 'Default action (Ctrl-C)',
    'scenario.handler': 'Custom handler',
    'scenario.blocked': 'Blocked and pending',
    'scenario.kill': 'SIGKILL',
    'phase.title': 'Stages',
    'phase.running': 'Running',
    'phase.generate': 'Signal sent',
    'phase.deliver': 'Delivery',
    'phase.done': 'Outcome',
    'proc.title': 'The process',
    'proc.state': 'State',
    'proc.alive': 'alive',
    'proc.dead': 'terminated',
    'doing.compute': 'computing in its loop',
    'doing.main': 'running main()',
    'doing.pause': 'main loop: asleep in pause()',
    'doing.handler': 'inside the signal handler',
    'doing.ended': 'gone',
    'doing.exited': 'returned from main() (exit status 0)',
    'tbl.title': 'Signal table in the PCB',
    'tbl.dispo': 'Disposition',
    'dispo.default': 'default',
    'dispo.handler': 'handler',
    'dispo.ignore': 'ignore',
    'mask.title': 'Blocked (mask)',
    'pending.title': 'Pending',
    none: 'none',
    'out.title': 'Terminal',
    handled: 'Handler ran {n} times',
    'handled.one': 'Handler ran once',
    'panel.table': 'Common signals',
    'tbl.name': 'Signal',
    'tbl.num': 'No.',
    'tbl.action': 'Default action',
    'tbl.catch': 'Catchable?',
    'action.terminate': 'terminate',
    'action.core': 'terminate + core dump',
    'action.ignore': 'ignore',
    'action.stop': 'stop',
    'action.continue': 'continue if stopped',
    yes: 'yes',
    no: 'no — never',
    'note.src':
      'Sources: SIGINT from the terminal (Ctrl-C), SIGSEGV from the hardware (invalid memory access → page fault → the kernel sends SIGSEGV), SIGCHLD from the kernel when a child ends, SIGTERM/SIGKILL/SIGUSR1 from `kill`.',
  },
  'zh-TW': {
    'init.default':
      '一個程式在執行迴圈，沒有安裝任何訊號處理。訊號是送給行程的小型通知：行程自己的指令出錯時，由核心同步送出；計時器、子行程結束、另一個行程（`kill`）或終端機（Ctrl-C）則非同步地送出。',
    'init.handler':
      '另一個程式 sigdemo.c 為 SIGINT 安裝自己的處理常式（訊號到達時核心會呼叫的一個函式），然後在 pause() 中等待訊號。',
    'init.blocked':
      '程式可以用訊號遮罩暫時阻擋某個訊號。在被阻擋期間到達的訊號會怎樣？如果到達了兩次呢？',
    'init.kill': '有些訊號無法被捕捉、阻擋或忽略。我們嘗試保護程式不被 SIGKILL 殺掉。',
    'def.running':
      '程式在迴圈中運算。它沒有為 SIGINT 安裝處理常式，所以 SIGINT 採用預設動作：終止。',
    'def.press':
      '使用者按下 Ctrl-C。終端機驅動程式回顯 `^C`，並把 SIGINT 送給前景行程群組（這裡只有這個行程）：核心在行程的 PCB 中把它標為待處理。',
    'def.deliver':
      '訊號在行程即將返回使用者模式時遞送。核心發現 SIGINT 處於待處理、沒有被阻擋，而且用預設的處置方式。',
    'def.terminate':
      'SIGINT 的預設動作是終止行程。它的父行程 shell 透過 wait() 得知它被 SIGINT 終止（`$?` 變成 130），但不會印出訊息；畫面上只看得到回顯的 `^C`。',
    'hand.install':
      '程式呼叫 sigaction(SIGINT, handler)：PCB 中 SIGINT 的處置方式變成「執行這個函式」。（signal() 函式做類似的事，但語意較不可攜。）',
    'hand.running': '程式進入主迴圈，在 pause() 中睡眠，等待訊號。',
    'hand.press': '使用者按下 Ctrl-C：終端機回顯 `^C`，SIGINT 對行程變成待處理。',
    'hand.deliver':
      '在返回使用者模式的路上，核心看到 SIGINT 處於待處理。處理常式執行期間，SIGINT 本身會被阻擋，所以處理常式不會被重複進入。核心安排讓處理常式先執行，之後原本的程式碼再繼續。',
    'hand.run':
      '處理常式執行，打斷主程式（這裡正在 pause() 中睡眠）。它應該做得很少：設一個旗標、用非同步訊號安全的函式寫一則訊息；因為被打斷的程式碼可能正在做某件事的一半（甚至在 malloc 或 printf 裡面）。',
    'hand.return':
      '處理常式返回；核心恢復被打斷的狀態並解除對 SIGINT 的阻擋。接著 pause() 回傳 −1、errno 為 EINTR（只要有處理常式執行過，它一定如此），迴圈條件看到 got_sigint，於是迴圈結束。終端機上的 read() 這類慢速呼叫也會同樣以 EINTR 失敗，除非處理常式是以 SA_RESTART 安裝的；pause() 則永遠不會重新啟動。',
    'hand.again':
      'main() 回傳 0：程式沒有被預設動作殺掉，而是看到自己的旗標後乾淨地結束。捕捉 SIGINT 或 SIGTERM，正是真正的程式能先關檔案、移除暫存檔的方法。',
    'blk.block':
      '程式用 sigprocmask() 阻擋 SIGUSR1（例如它正在臨界區），而且為它設有處理常式。阻擋只是延後遞送，不會丟掉訊號。',
    'blk.send1': 'SIGUSR1 被送出。因為它被阻擋，無法遞送；它被記錄為待處理。',
    'blk.send2':
      '第一個待處理時，同一個訊號又被送出第二次。標準訊號「不會」排隊：待處理集合是位元遮罩，所以第二個與第一個合併了。',
    'blk.pending': '程式繼續執行；待處理的 SIGUSR1 在等待。送了兩次，只有一個待處理位元。',
    'blk.unblock':
      '程式解除對 SIGUSR1 的阻擋。核心立刻遞送待處理的訊號，在 sigprocmask() 返回給呼叫者之前。處理常式執行期間，SIGUSR1 本身仍被阻擋，所以遮罩裡還看得到它。',
    'blk.run': '處理常式執行了，只有一次，雖然訊號送了兩次。程式不能用一般的訊號來計算事件的數量。',
    'blk.done':
      '回到 `main`，程式印出處理常式執行的次數：雖然 SIGUSR1 送了兩次，卻只執行一次。（即時訊號，即 SIGRTMIN 以上的，則會排隊。）',
    'kill.try': '程式嘗試為 SIGKILL 安裝處理常式，好讓自己永遠不會被終止……',
    'kill.fail':
      'sigaction 以 EINVAL 失敗：SIGKILL 與 SIGSTOP 既不能被捕捉、也不能被阻擋或忽略。這讓管理員幾乎能停止任何行程（行程編號為 1 的 `init` 受到保護）。',
    'kill.send': '`kill -9` 把 SIGKILL 送給程式。',
    'kill.deliver': '核心完全不經過程式就遞送它：沒有任何處理常式或遮罩能擋住它。',
    'kill.dead':
      '行程立刻被終止，沒有機會清理。這就是為什麼應該先試 SIGTERM（可捕捉、客氣地要求）。',
    'scenario.label': '情境',
    'scenario.default': '預設動作（Ctrl-C）',
    'scenario.handler': '自訂處理常式',
    'scenario.blocked': '被阻擋與待處理',
    'scenario.kill': 'SIGKILL',
    'phase.title': '階段',
    'phase.running': '執行中',
    'phase.generate': '送出訊號',
    'phase.deliver': '遞送',
    'phase.done': '結果',
    'proc.title': '行程',
    'proc.state': '狀態',
    'proc.alive': '存活',
    'proc.dead': '已終止',
    'doing.compute': '在迴圈中運算',
    'doing.main': '正在執行 main()',
    'doing.pause': '主迴圈：在 pause() 中睡眠',
    'doing.handler': '在訊號處理常式中',
    'doing.ended': '已不存在',
    'doing.exited': '已從 main() 返回（結束狀態 0）',
    'tbl.title': 'PCB 中的訊號表',
    'tbl.dispo': '處置方式',
    'dispo.default': '預設',
    'dispo.handler': '處理常式',
    'dispo.ignore': '忽略',
    'mask.title': '被阻擋（遮罩）',
    'pending.title': '待處理',
    none: '沒有',
    'out.title': '終端機',
    handled: '處理常式執行了 {n} 次',
    'panel.table': '常見的訊號',
    'tbl.name': '訊號',
    'tbl.num': '編號',
    'tbl.action': '預設動作',
    'tbl.catch': '可以捕捉嗎？',
    'action.terminate': '終止',
    'action.core': '終止並產生 core dump',
    'action.ignore': '忽略',
    'action.stop': '停止',
    'action.continue': '若已停止則繼續',
    yes: '可以',
    no: '不行，永遠不行',
    'note.src':
      '來源：SIGINT 來自終端機（Ctrl-C）、SIGSEGV 來自硬體（無效的記憶體存取 → page fault（分頁錯誤）→ 核心送出 SIGSEGV）、SIGCHLD 在子行程結束時來自核心、SIGTERM／SIGKILL／SIGUSR1 來自 `kill`。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
