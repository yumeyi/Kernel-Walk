import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'scenario.label': 'Scenario',
    'scenario.free-frame': 'Fault, free frame available',
    'scenario.victim': 'Fault, memory full (dirty victim)',
    'scenario.illegal': 'Illegal reference',
    'scenario.pure': 'Pure demand paging (cold start)',
    'phase.title': 'Stages',
    'flow.label': 'Steps of handling a page fault, with the current one highlighted',
    'flow.access': 'CPU',
    'flow.check': 'PT (i)',
    'flow.frame': 'Frame',
    'flow.read': 'Disk',
    'flow.update': 'PT (v)',
    'flow.restart': 'Retry',
    'phase.access': 'Reference',
    'phase.trap': 'Trap to the OS',
    'phase.check': 'Check legality',
    'phase.frame': 'Find a frame',
    'phase.writeback': 'Save the victim',
    'phase.read': 'Read from disk',
    'phase.update': 'Update the page table',
    'phase.restart': 'Restart the instruction',
    'phase.terminate': 'Terminate',
    'pt.title': 'Page table',
    'pt.page': 'Page',
    'pt.valid': 'v/i',
    'pt.where': 'Frame / disk',
    'pt.disk': 'disk',
    'pt.illegal': 'not in address space',
    'mem.title': 'Physical memory',
    'mem.free': 'free',
    'mem.frame': 'Frame {n}',
    'mem.dirty': 'dirty',
    'mem.page': 'page {n}',
    'mem.victim': 'victim',
    'mem.target': 'target',
    'st.title': 'Process and disk',
    'st.mode': 'Mode',
    'st.user': 'user',
    'st.kernel': 'kernel',
    'st.pcb': 'Process',
    'st.running': 'running',
    'st.blocked': 'waiting for disk',
    'st.ready': 'ready (waiting for the CPU)',
    'st.terminated': 'terminated',
    'st.faults': 'Page faults',
    'st.reads': 'Disk reads',
    'st.writes': 'Disk writes',
    'step.start':
      'The process has pages 0–{last} ({legal} in all), but memory holds at most {frames} of them at once. Resident now: {resident}. Pages are loaded only when they are referenced: demand paging.',
    'step.ref.fetch':
      'The CPU fetches an instruction from page {p}. The MMU checks the valid bit of page-table entry {p}: v/i = {v}.',
    'step.ref.read':
      'The instruction reads data in page {p}. The MMU checks the valid bit of page-table entry {p}: v/i = {v}.',
    'step.ref.write':
      'The instruction writes data in page {p}. The MMU checks the valid bit of page-table entry {p}: v/i = {v}.',
    'step.trap':
      'The valid bit is 0, so the MMU raises a page fault: a trap into the kernel (user mode → kernel mode). The registers are saved and the faulting address is recorded.',
    'step.illegal':
      'Page {p} is not in the process’s address space (legal pages are 0–{legal}). This is an illegal reference, not a missing page: the OS sends the process a fatal signal (on Linux SIGSEGV, whose default action terminates it).',
    'step.legal':
      'The kernel consults the process’s own record: page {p} is legal and its contents are on disk at block {block}. It is only not in memory yet.',
    'step.freeFrame': 'Frame {f} is on the free-frame list. The kernel takes it.',
    'step.victim':
      'No frame is free. The kernel picks a victim: frame {f}, which holds page {v} (the page loaded first; real systems use a replacement policy). It is clean, so it can simply be dropped.',
    'step.victimDirty':
      'No frame is free. The kernel picks a victim: frame {f}, which holds page {v} (the page loaded first; real systems use a replacement policy). It is dirty, so it must be written back first.',
    'step.writeback':
      'The victim page {v} was modified, so it is written back to disk block {block} before its frame is reused. A clean victim would skip this write.',
    'step.invalidate':
      'The victim’s page-table entry {v} is marked invalid and frame {f} is released.',
    'step.readStart':
      'The kernel starts a disk read of block {block} into frame {f}. The process is blocked and another process can use the CPU while the disk works.',
    'step.readDone':
      'The disk interrupt reports that the read is finished: page {p} now fills frame {f}.',
    'step.update':
      'The kernel sets page-table entry {p}: frame {f}, valid bit 1. The page is now in memory.',
    'step.restart':
      'The disk is done and the process is ready; once it gets the CPU again, the faulting instruction is restarted from the beginning, back in user mode.',
    'step.hit':
      'This time the valid bit is 1: the MMU maps page {p} to frame {f} and the access completes. The process never noticed the fault, except that it was slow.',
    'step.hitDirect':
      'The valid bit is 1: the MMU maps page {p} to frame {f} and the access completes at full speed, with no fault.',
    'step.hitWrite':
      'The write completes in frame {f} (page {p}). The hardware sets the dirty bit: this page must be saved if it is ever chosen as a victim.',
    'step.done': 'References: {refs}; page faults: {faults}.',
  },
  'zh-TW': {
    'scenario.label': '情境',
    'scenario.free-frame': 'Page fault，有 free frame',
    'scenario.victim': 'Page fault，記憶體已滿（修改過的犧牲者）',
    'scenario.illegal': '非法參照',
    'scenario.pure': '純 demand paging（冷啟動）',
    'phase.title': '階段',
    'flow.label': '處理 page fault 的各個步驟，目前的步驟以醒目標示',
    'flow.access': 'CPU',
    'flow.check': 'Page table (i)',
    'flow.frame': 'Frame',
    'flow.read': '磁碟',
    'flow.update': 'Page table (v)',
    'flow.restart': '重新執行',
    'phase.access': '參照',
    'phase.trap': '陷入作業系統',
    'phase.check': '檢查合法性',
    'phase.frame': '找一個 frame',
    'phase.writeback': '儲存犧牲者',
    'phase.read': '從磁碟讀入',
    'phase.update': '更新 page table',
    'phase.restart': '重新執行指令',
    'phase.terminate': '終止',
    'pt.title': 'Page table',
    'pt.page': 'Page',
    'pt.valid': 'v/i',
    'pt.where': 'Frame／磁碟',
    'pt.disk': '磁碟',
    'pt.illegal': '不在位址空間內',
    'mem.title': '實體記憶體',
    'mem.free': '空閒',
    'mem.frame': 'Frame {n}',
    'mem.dirty': '已修改（dirty）',
    'mem.page': 'Page {n}',
    'mem.victim': '犧牲者',
    'mem.target': '目標',
    'st.title': '行程與磁碟',
    'st.mode': '模式',
    'st.user': '使用者',
    'st.kernel': '核心',
    'st.pcb': '行程',
    'st.running': '執行中',
    'st.blocked': '等待磁碟',
    'st.ready': '就緒（等待 CPU）',
    'st.terminated': '已終止',
    'st.faults': 'Page fault 次數',
    'st.reads': '磁碟讀取',
    'st.writes': '磁碟寫入',
    'step.start':
      '行程有 {legal} 個 page（0–{last}），但記憶體只有 {frames} 個 frame，目前有 {resident} 個 page 在記憶體中。page 只在被參照時才載入：這就是 demand paging。',
    'step.ref.fetch':
      'CPU 從 page {p} 擷取指令。MMU 檢查 page table 第 {p} 項的有效位元：v/i = {v}。',
    'step.ref.read':
      '指令讀取 page {p} 中的資料。MMU 檢查 page table 第 {p} 項的有效位元：v/i = {v}。',
    'step.ref.write':
      '指令寫入 page {p} 中的資料。MMU 檢查 page table 第 {p} 項的有效位元：v/i = {v}。',
    'step.trap':
      '有效位元是 0，所以 MMU 發出 page fault：陷入核心（使用者模式 → 核心模式）。暫存器被儲存，錯誤位址被記錄下來。',
    'step.illegal':
      'page {p} 不在行程的位址空間內（合法 page 是 0–{legal}）。這是非法參照，而不是一般的 page fault：作業系統對該行程傳送致命的訊號（Linux 上是 SIGSEGV，預設動作是終止行程）。',
    'step.legal':
      '核心查閱行程自己的記錄：page {p} 合法，內容在磁碟的區塊 {block}。它只是還沒進入記憶體。',
    'step.freeFrame': 'frame {f} 在 free-frame list 上。核心取用它。',
    'step.victim':
      '沒有 free frame。核心挑選犧牲者：frame {f}，存放 page {v}（最早載入的 page；真實系統使用置換策略）。它沒有被修改過，可以直接丟棄。',
    'step.victimDirty':
      '沒有 free frame。核心挑選犧牲者：frame {f}，存放 page {v}（最早載入的 page；真實系統使用置換策略）。它被修改過，必須先寫回。',
    'step.writeback':
      '犧牲者 page {v} 被修改過，所以在重用它的 frame 之前，先寫回磁碟區塊 {block}。沒被修改的犧牲者可以省下這次寫入。',
    'step.invalidate': '犧牲者的 page table 第 {v} 項被標為無效，frame {f} 被釋放。',
    'step.readStart':
      '核心啟動磁碟讀取，把區塊 {block} 讀進 frame {f}。行程被阻塞，磁碟工作時其他行程可以使用 CPU。',
    'step.readDone': '磁碟中斷通知讀取完成：page {p} 現在填滿了 frame {f}。',
    'step.update': '核心設定 page table 第 {p} 項：frame {f}、有效位元 1。該 page 現在在記憶體中。',
    'step.restart':
      '磁碟完成、行程就緒；它再度取得 CPU 後，導致錯誤的指令回到使用者模式，從頭重新執行。',
    'step.hit':
      '這次有效位元是 1：MMU 把 page {p} 映射到 frame {f}，存取完成。行程完全沒有察覺錯誤，只是覺得很慢。',
    'step.hitDirect':
      '有效位元是 1：MMU 把 page {p} 映射到 frame {f}，存取全速完成，沒有發生錯誤。',
    'step.hitWrite':
      '寫入在 frame {f}（page {p}）完成。硬體設定修改位元：這個 page 若被選為犧牲者，就必須先儲存。',
    'step.done': '{refs} 次參照，{faults} 次 page fault。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
