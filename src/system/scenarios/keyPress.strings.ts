/** Narration for the key-press scenario. */
export const keyPressStrings = {
  en: {
    'scenario.key-press': 'Press a key',
    'variant.key': 'A letter',
    'variant.enter': 'Enter',
    'key.start.1':
      'cat (P1) is blocked in `read()` on the terminal. The terminal is in canonical (line) mode, so the kernel collects characters until Enter. P2 runs on CPU 0. (A PS/2 keyboard and a text console keep the picture simple.)',
    'key.start.2':
      'cat (P1) is blocked in `read()` on the terminal. The terminal is in canonical (line) mode, so the kernel collects characters until Enter. P2 runs on CPU 1 and CPU 0 is idle. (A PS/2 keyboard and a text console keep the picture simple.)',
    'key.press.key':
      'You press “i”. The keyboard controller stores the scan code in its output register and raises IRQ 1, which the I/O APIC turns into an interrupt for CPU 0.',
    'key.press.enter':
      'You press Enter. The keyboard controller stores the scan code in its output register and raises IRQ 1, which the I/O APIC turns into an interrupt for CPU 0.',
    'key.irq.1':
      'CPU 0 finishes P2’s current instruction, saves its state, switches to kernel mode and jumps through the interrupt descriptor table (IDT) to the keyboard interrupt handler.',
    'key.irq.2':
      'CPU 0 leaves its idle halt and jumps through the interrupt descriptor table (IDT) to the keyboard interrupt handler. The idle task already runs in kernel mode, so there is no user-to-kernel switch.',
    'key.read.key':
      'The handler reads the scan code of the “i” key from the controller’s data port (I/O port 0x60).',
    'key.read.enter':
      'The handler reads the scan code of the Enter key from the controller’s data port (I/O port 0x60).',
    'key.tty.key.1':
      'On the way out of the interrupt the scheduler usually switches CPU 0 to the kernel worker thread right away; P2 is preempted and waits in the ready queue. The worker runs the deferred work: it hands the character to the terminal’s line discipline, which first echoes it: the console driver draws it in the frame buffer, so you see what you typed.',
    'key.tty.key.2':
      'CPU 0 leaves the interrupt and runs a kernel worker thread instead of idling. The worker runs the deferred work: it hands the character to the terminal’s line discipline, which first echoes it: the console driver draws it in the frame buffer, so you see what you typed.',
    'key.tty.enter.1':
      'On the way out of the interrupt the scheduler usually switches CPU 0 to the kernel worker thread right away; P2 is preempted and waits in the ready queue. The worker runs the deferred work: it hands the carriage return (Enter sends `\\r`) to the terminal’s line discipline, which turns it into a newline (`ICRNL`) and first echoes it, so the cursor moves to the next line.',
    'key.tty.enter.2':
      'CPU 0 leaves the interrupt and runs a kernel worker thread instead of idling. The worker runs the deferred work: it hands the carriage return (Enter sends `\\r`) to the terminal’s line discipline, which turns it into a newline (`ICRNL`) and first echoes it, so the cursor moves to the next line.',
    'key.queue.key':
      'Then the line discipline appends the character to the line buffer: “hi”. The line is not finished yet.',
    'key.queue.enter': 'Then the line discipline appends the newline to the line buffer: “hi⏎”.',
    'key.eoi.1':
      'Because the line is not complete, cat stays asleep. The worker is done, and CPU 0 goes back to P2.',
    'key.eoi.2':
      'Because the line is not complete, cat stays asleep. The worker is done, and CPU 0 goes back to idle.',
    'key.done.key':
      'Done. One key press cost one interrupt and a few microseconds of kernel time. cat was not woken: canonical mode delivers whole lines.',
    'key.wake':
      'A whole line is now ready: the line discipline marks where it ends and wakes the processes waiting to read the terminal, so cat moves from Waiting to Ready.',
    'key.switch.1':
      'When the worker is done, the scheduler picks the next task for CPU 0. cat has just woken after sleeping, so it is a likely pick and runs before P2, which keeps waiting in the ready queue. cat continues inside `read()` in kernel mode.',
    'key.switch.2':
      'CPU 0 has nothing else to do, so the scheduler runs cat right away; it continues inside `read()` in kernel mode.',
    'key.copy':
      '`read()` copies the line “hi\\n” (3 bytes) from the TTY buffer into cat’s buffer and returns 3 to user mode.',
    'key.write':
      'cat writes the line to standard output — the same terminal — with `write(1, "hi\\n", 3)`; the console driver draws it on the screen.',
    'key.done.enter.1':
      'Done. cat calls `read()` again and sleeps until the next line, and CPU 0 goes back to P2.',
    'key.done.enter.2':
      'Done. cat calls `read()` again and sleeps until the next line, and CPU 0 goes back to idle.',
    'obs.key.0': 'Terminal settings: icanon (line mode) and echo are the ones used here.',
    'obs.key.1':
      'Turns line mode off: cat now receives every key at once. Stop cat with Ctrl-C, then run `stty sane` to restore it.',
    'obs.key.2': 'Keyboard interrupt counts (PS/2 keyboards appear as i8042).',
    'obs.key.3': 'Key events as the input layer sees them, before the terminal.',
    'key.ack':
      'The handler passes the scan code to the keyboard driver, which translates it into a key and queues the character for the terminal. The “end of interrupt” (EOI) for CPU 0’s local APIC, inside the CPU, is shown here, but for an edge-triggered IRQ such as IRQ 1 Linux writes it as the interrupt is accepted, before the handler runs, so the next interrupt could already arrive; the I/O APIC needs no acknowledgment. The rest of the work is deferred to a kernel worker thread.',
  },
  'zh-TW': {
    'scenario.key-press': '按下鍵盤',
    'variant.key': '一般字母鍵',
    'variant.enter': 'Enter 鍵',
    'key.start.1':
      'cat（P1）在終端機上的 `read()` 中阻塞。終端機處於標準（行）模式，核心會收集字元直到按下 Enter。CPU 0 上執行 P2。（以 PS/2 鍵盤與文字主控台為例，畫面較單純。）',
    'key.start.2':
      'cat（P1）在終端機上的 `read()` 中阻塞。終端機處於標準（行）模式，核心會收集字元直到按下 Enter。P2 在 CPU 1 上執行，CPU 0 閒置。（以 PS/2 鍵盤與文字主控台為例，畫面較單純。）',
    'key.press.key':
      '你按下「i」。鍵盤控制器把掃描碼存進輸出暫存器並發出 IRQ 1，I/O APIC 再把它轉成給 CPU 0 的中斷。',
    'key.press.enter':
      '你按下 Enter。鍵盤控制器把掃描碼存進輸出暫存器並發出 IRQ 1，I/O APIC 再把它轉成給 CPU 0 的中斷。',
    'key.irq.1':
      'CPU 0 做完 P2 目前的指令後保存它的狀態、切換到核心模式，經由中斷描述子表（IDT）跳到鍵盤的 ISR（interrupt service routine，中斷處理常式）。',
    'key.irq.2':
      'CPU 0 離開閒置暫停，經由中斷描述子表（IDT）跳到鍵盤的 ISR（interrupt service routine，中斷處理常式）。閒置任務本來就在核心模式執行，所以這裡沒有使用者／核心模式切換。',
    'key.read.key': '處理常式從控制器的資料埠（I/O 埠 0x60）讀出按鍵「i」的掃描碼。',
    'key.read.enter': '處理常式從控制器的資料埠（I/O 埠 0x60）讀出 Enter 鍵的掃描碼。',
    'key.tty.key.1':
      '離開中斷時，排程器通常會立刻把 CPU 0 切給核心工作執行緒；P2 被搶占，在就緒佇列等待。工作執行緒執行延後的工作：把字元交給終端機的行規範（line discipline），行規範先回顯（echo）：主控台驅動程式把字元畫進畫面緩衝區（frame buffer），你就看得到自己打的字。',
    'key.tty.key.2':
      'CPU 0 離開中斷後不再閒置，改為執行核心工作執行緒。工作執行緒執行延後的工作：把字元交給終端機的行規範（line discipline），行規範先回顯（echo）：主控台驅動程式把字元畫進畫面緩衝區（frame buffer），你就看得到自己打的字。',
    'key.tty.enter.1':
      '離開中斷時，排程器通常會立刻把 CPU 0 切給核心工作執行緒；P2 被搶占，在就緒佇列等待。工作執行緒執行延後的工作：把歸位字元（Enter 送出的是 `\\r`）交給終端機的行規範（line discipline）；行規範依 `ICRNL` 把它轉成換行字元並先回顯，畫面上的游標移到下一行。',
    'key.tty.enter.2':
      'CPU 0 離開中斷後不再閒置，改為執行核心工作執行緒。工作執行緒執行延後的工作：把歸位字元（Enter 送出的是 `\\r`）交給終端機的行規範（line discipline）；行規範依 `ICRNL` 把它轉成換行字元並先回顯，畫面上的游標移到下一行。',
    'key.queue.key': '接著行規範把字元附加到行緩衝區：「hi」。這一行還沒結束。',
    'key.queue.enter': '接著行規範把換行字元附加到行緩衝區：「hi⏎」。',
    'key.eoi.1': '這一行還沒完成，所以 cat 繼續睡。工作執行緒做完後，CPU 0 回去執行 P2。',
    'key.eoi.2': '這一行還沒完成，所以 cat 繼續睡。工作執行緒做完後，CPU 0 回到閒置。',
    'key.done.key':
      '完成。按一個鍵只花一次中斷與幾微秒的核心時間。cat 沒有被喚醒：標準模式只會交付完整的一行。',
    'key.wake':
      '完整的一行已經就緒：行規範記下這一行的結尾，並喚醒等著讀這個終端機的行程，cat 從等待變成就緒。',
    'key.switch.1':
      '工作執行緒做完後，排程器為 CPU 0 選出下一個任務。cat 剛從睡眠中被喚醒，很可能被選中，於是先於 P2 執行，P2 繼續在就緒佇列等待。cat 在核心模式中從 `read()` 內部繼續執行。',
    'key.switch.2':
      'CPU 0 沒有其他工作，所以排程器立刻執行 cat；它在核心模式中從 `read()` 內部繼續執行。',
    'key.copy':
      '`read()` 把這一行「hi\\n」（3 個位元組）從 tty 緩衝區複製到 cat 的緩衝區，並回傳 3 給使用者模式。',
    'key.write':
      'cat 用 `write(1, "hi\\n", 3)` 把這一行寫到標準輸出，也就是同一個終端機；主控台驅動程式把它畫到螢幕上。',
    'key.done.enter.1': '完成。cat 再次呼叫 `read()` 並睡到下一行輸入，CPU 0 回去執行 P2。',
    'key.done.enter.2': '完成。cat 再次呼叫 `read()` 並睡到下一行輸入，CPU 0 回到閒置。',
    'obs.key.0': '終端機設定：這裡用到的是 icanon（行模式）與 echo。',
    'obs.key.1':
      '關閉行模式：cat 會立刻收到每個按鍵。按 Ctrl-C 結束 cat 後，再執行 `stty sane` 恢復設定。',
    'obs.key.2': '鍵盤中斷次數（PS/2 鍵盤顯示為 i8042）。',
    'obs.key.3': '輸入子系統看到的按鍵事件（還沒到終端機之前）。',
    'key.ack':
      '處理常式把掃描碼交給鍵盤驅動程式，由它轉換成按鍵，再把字元排入終端機的佇列。圖中把給 CPU 0 內部 local APIC 的「中斷結束」（EOI）畫在這裡，但對 IRQ 1 這類邊緣觸發的中斷，Linux 在接受中斷時、處理常式執行之前就寫入 EOI，所以下一個中斷其實已經可以送進來；I/O APIC 不需要回應。其餘工作延後交給核心工作執行緒（kworker）處理。',
  },
};
