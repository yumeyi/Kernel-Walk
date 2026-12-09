import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.none':
      'Process A contains an infinite loop (`for (;;) {}`). Processes B (3 ticks of work) and C (4 ticks) are waiting. There is no timer. The OS hands the CPU to A — and once a user program runs, only the program itself can give it back.',
    'init.timer':
      'Same processes, but the kernel loaded a hardware timer before starting each process: every {n} ticks it raises an interrupt, which the program cannot ignore or delay.',
    'init.timer.one':
      'Same processes, but the kernel loaded a hardware timer before starting each process: every tick it raises an interrupt, which the program cannot ignore or delay.',
    'init.hack':
      'The timer is on, but process A is malicious: its first instruction tries to switch the timer off.',
    'hack.try':
      'A executes the instruction that writes the timer register. That is a privileged instruction and A is in user mode.',
    'hack.fault': 'The CPU refuses and traps into the kernel. The timer is untouched.',
    'hack.kill':
      'The kernel terminates A and dispatches {to}. The timer keeps working for everyone else.',
    'tick.run': 'Tick {t}: process {proc} runs on the CPU.',
    'exit.switch':
      '{from} finishes its work and exits. The OS regains control and gives the CPU to {to}.',
    'exit.last':
      '{from} finishes its work and exits. No other processes remain runnable, so the OS regains control and waits.',
    'irq.switch':
      'The timer reaches zero: interrupt! The kernel takes the CPU from {from} — which was still running — and dispatches {to}, reloading the timer.',
    'irq.same': 'The timer fires, but only {proc} is ready, so it simply continues.',
    'end.none':
      'After {t} ticks the infinite loop still owns the CPU. B has {b} and C has {c} ticks of work left; they are starved. Without a timer the OS cannot get the CPU back unless the program blocks, exits or faults — this one never will.',
    'end.ok':
      'B and C have finished. The infinite loop never stopped them, because the OS kept regaining control.',
    'end.okHack':
      'B and C have finished. The attempt to switch the timer off only got A terminated; the timer kept the OS in control.',
    'end.limit': 'The demo stops here.',
    'mode.label': 'System',
    'mode.none': 'No timer',
    'mode.timer': 'With a timer',
    'mode.hack': 'Timer + disable attempt',
    'in.quantum': 'Quantum (ticks)',
    'row.cpu': 'CPU owner',
    'row.os': 'OS in control',
    'stat.counter': 'Timer counter',
    'stat.counterNone': 'no timer',
    'stat.counterIdle': 'stopped',
    'stat.counterIdleWhy': 'nothing to run',
    'stat.b': 'B work left',
    'stat.c': 'C work left',
    'stat.done': 'done',
    'stat.dead': 'terminated',
    'proc.A': 'A (infinite loop)',
    'proc.B': 'B',
    'proc.C': 'C',
    'stat.finish': 'Finished at tick',
    'stat.never': 'never',
    'panel.compare': 'Outcome',
  },
  'zh-TW': {
    'init.none':
      '行程 A 含有無窮迴圈（`for (;;) {}`）。行程 B（需要 3 個 tick）與 C（需要 4 個 tick）在等待。沒有計時器。作業系統把 CPU 交給 A，而一旦使用者程式開始執行，就只有程式自己能把 CPU 還回來。',
    'init.timer':
      '同樣的行程，但核心在啟動每個行程之前載入了硬體計時器：每 {n} 個 tick 它就引發一次中斷，程式無法忽略或延後。',
    'init.hack': '計時器是開著的，但行程 A 是惡意的：它的第一條指令就是想把計時器關掉。',
    'hack.try': 'A 執行寫入計時器暫存器的指令。這是特權指令，而 A 在使用者模式下。',
    'hack.fault': 'CPU 拒絕執行並陷入核心。計時器毫髮無傷。',
    'hack.kill': '核心終止 A 並派送 {to}。計時器繼續為其他所有人運作。',
    'tick.run': '第 {t} 個 tick：行程 {proc} 在 CPU 上執行。',
    'exit.switch': '{from} 做完工作並結束。作業系統重新取得控制權，把 CPU 交給 {to}。',
    'exit.last': '{from} 做完工作並結束。已經沒有其他可執行的行程，作業系統重新取得控制權並等待。',
    'irq.switch':
      '計時器數到零：中斷！核心從仍在執行的 {from} 手中收回 CPU，並派送 {to}，同時重新載入計時器。',
    'irq.same': '計時器響了，但只有 {proc} 就緒，所以它直接繼續。',
    'end.none':
      '經過 {t} 個 tick，無窮迴圈仍然占著 CPU。B 還有 {b} 個、C 還有 {c} 個 tick 的工作沒做；它們陷入飢餓（starvation）。沒有計時器，除非程式阻塞、結束或出錯，否則作業系統無法把 CPU 拿回來，而這個程式永遠不會。',
    'end.ok': 'B 與 C 都完成了。無窮迴圈從未擋住它們，因為作業系統一直能重新取得控制權。',
    'end.okHack':
      'B 與 C 都完成了。想關掉計時器的企圖只讓 A 被終止；計時器讓作業系統始終保有控制權。',
    'end.limit': '示範到此為止。',
    'mode.label': '系統',
    'mode.none': '沒有計時器',
    'mode.timer': '有計時器',
    'mode.hack': '計時器 + 試圖關掉它',
    'in.quantum': '時間配額（tick）',
    'row.cpu': 'CPU 擁有者',
    'row.os': '作業系統掌控中',
    'stat.counter': '計時器計數',
    'stat.counterNone': '沒有計時器',
    'stat.counterIdle': '已停止',
    'stat.counterIdleWhy': '沒有可執行的行程',
    'stat.b': 'B 剩餘工作',
    'stat.c': 'C 剩餘工作',
    'stat.done': '已完成',
    'stat.dead': '已終止',
    'proc.A': 'A（無窮迴圈）',
    'proc.B': 'B',
    'proc.C': 'C',
    'stat.finish': '完成於第幾個 tick',
    'stat.never': '永遠不會',
    'panel.compare': '結果',
  },
});

export type StringKey = keyof (typeof strings)['en'];
