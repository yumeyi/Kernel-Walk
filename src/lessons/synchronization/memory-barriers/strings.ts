import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'n.init':
      'Two CPUs share memory. Choose which CPU executes its next instruction, or writes one buffered store back to memory.',
    'n.initSc':
      'Two CPUs share memory. Choose which CPU executes its next instruction; under sequential consistency every store reaches memory at once.',
    'n.storeBuffered':
      '{who} executes {addr} = {v}: the store goes into its store buffer. Memory does not change yet, so the other CPU cannot see it.',
    'n.storeSc':
      '{who} executes {addr} = {v}: under sequential consistency the store reaches memory at once.',
    'n.load': '{who} loads {addr} from memory: {reg} = {v}.',
    'n.loadForward':
      '{who} loads {addr}: its own store buffer holds a newer value, so {reg} = {v} (store forwarding).',
    'n.loadStale':
      '{who} loads {addr} from memory: {reg} = {v}. The other CPU has already executed a store to {addr}, but it is still waiting in its buffer, so this load does not see it.',
    'n.fence': '{who} executes the fence: its store buffer is empty, so it may continue.',
    'n.fenceBlocked':
      '{who} cannot pass the fence while its store buffer holds stores. Write them back first.',
    'n.drain': '{who}’s oldest buffered store ({addr} = {v}) is written to memory.',
    'n.jumpTakenCs':
      '{who} tests {reg} = {v}: the jump is taken, so {who} enters the critical section.',
    'n.jumpTakenWait':
      '{who} tests {reg} = {v}: the jump is taken, back to the top of the wait loop, so {who} keeps waiting.',
    'n.jumpNotCs':
      '{who} tests {reg} = {v}: the jump is not taken, so {who} falls through into the critical section.',
    'n.jumpNotNext':
      '{who} tests {reg} = {v}: the jump is not taken, so {who} goes on to the next test.',
    'n.leaveCs': '{who} leaves the critical section.',
    'n.violation':
      'Both CPUs are in the critical section at the same time: mutual exclusion is violated!',
    'n.nothing': '{who} has no buffered store to write back.',
    'n.done': '{who} has finished its program.',
    'scenario.label': 'Program',
    'scenario.sb': 'Store buffering',
    'scenario.mp': 'Message passing',
    'scenario.peterson': 'Peterson’s algorithm',
    'model.label': 'Memory model',
    'model.sc': 'Sequentially consistent',
    'model.tso': 'Store buffers (x86-TSO)',
    'fence.label': 'Fence',
    'fence.off': 'No fence',
    'fence.on': 'mfence',
    'cpu.title': 'CPU {who}',
    'cpu.regs': 'registers',
    'cpu.buffer': 'store buffer',
    'cpu.empty': 'empty',
    'cpu.step': 'Step {who}',
    'cpu.drain': 'Write back {who}’s oldest store',
    'cpu.fenceWait': 'fence waits',
    'cpu.finished': 'finished',
    'mem.title': 'Memory',
    'banner.violation':
      'Mutual exclusion violated: both CPUs entered the critical section at once.',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'panel.verify': 'Verifier',
    'verify.intro':
      'Every order of steps and write-backs, explored automatically ({states} reachable states).',
    'verify.introSc': 'Every order of steps, explored automatically ({states} reachable states).',
    'verify.outcomes': 'Possible results',
    'verify.bufferOnly': 'store buffers only',
    'verify.exclusion': 'Mutual exclusion',
    'verify.holds': 'holds in every schedule',
    'verify.broken': 'broken by some schedule',
    'verify.show': 'Show a schedule that breaks it',
    'verify.sbHint':
      'Under sequential consistency 0/0 is impossible: whichever store ran first is visible to the other CPU’s load. With store buffers it becomes possible.',
    'verify.sbHintFence':
      'Under sequential consistency 0/0 is impossible: whichever store ran first is visible to the other CPU’s load. Store buffers would make it possible; mfence rules it out again.',
    'verify.mpHint':
      'On x86 stores become visible in program order, so r1 = 1 with r2 = 0 never happens. ARM and POWER allow it unless fences or release/acquire are used.',
  },
  'zh-TW': {
    'n.init':
      '兩顆 CPU 共享記憶體。請選擇由哪顆 CPU 執行下一條指令，或把一筆緩衝中的 store 寫回記憶體。',
    'n.initSc':
      '兩顆 CPU 共享記憶體。請選擇由哪顆 CPU 執行下一條指令；在循序一致性下，每個 store 都立刻到達記憶體。',
    'n.storeBuffered':
      '{who} 執行 {addr} = {v}：這個 store 進入它的 store buffer。記憶體還沒有改變，所以另一顆 CPU 看不到。',
    'n.storeSc': '{who} 執行 {addr} = {v}：在循序一致性下，store 立刻到達記憶體。',
    'n.load': '{who} 從記憶體 load {addr}：{reg} = {v}。',
    'n.loadForward':
      '{who} load {addr}：它自己的 store buffer 有較新的值，所以 {reg} = {v}（store forwarding）。',
    'n.loadStale':
      '{who} 從記憶體 load {addr}：{reg} = {v}。另一顆 CPU 其實已經執行了對 {addr} 的 store，但它還在自己的 buffer 裡，所以這次 load 看不到。',
    'n.fence': '{who} 執行 fence：它的 store buffer 是空的，所以可以繼續。',
    'n.fenceBlocked':
      '{who} 的 store buffer 還有 store，無法通過 fence。請先把這些 store 全部寫回。',
    'n.drain': '{who} 最舊的一筆緩衝 store（{addr} = {v}）被寫入記憶體。',
    'n.jumpTakenCs': '{who} 檢查 {reg} = {v}：跳躍成立，{who} 進入臨界區。',
    'n.jumpTakenWait': '{who} 檢查 {reg} = {v}：跳躍成立，回到等待迴圈的開頭，{who} 繼續等待。',
    'n.jumpNotCs': '{who} 檢查 {reg} = {v}：跳躍不成立，{who} 往下進入臨界區。',
    'n.jumpNotNext': '{who} 檢查 {reg} = {v}：跳躍不成立，{who} 接著做下一項檢查。',
    'n.leaveCs': '{who} 離開臨界區。',
    'n.violation': '兩顆 CPU 同時位於臨界區：互斥被破壞了！',
    'n.nothing': '{who} 沒有可以寫回的緩衝 store。',
    'n.done': '{who} 已經執行完它的程式。',
    'scenario.label': '程式',
    'scenario.sb': 'Store buffering',
    'scenario.mp': '訊息傳遞',
    'scenario.peterson': 'Peterson 演算法',
    'model.label': '記憶體模型',
    'model.sc': '循序一致',
    'model.tso': 'Store buffer（x86-TSO）',
    'fence.label': 'Fence',
    'fence.off': '沒有 fence',
    'fence.on': 'mfence',
    'cpu.title': 'CPU {who}',
    'cpu.regs': '暫存器',
    'cpu.buffer': 'store buffer',
    'cpu.empty': '空',
    'cpu.step': '執行 {who} 一步',
    'cpu.drain': '寫回 {who} 最舊的一筆 store',
    'cpu.fenceWait': 'fence 在等待',
    'cpu.finished': '已完成',
    'mem.title': '記憶體',
    'banner.violation': '互斥條件曾被破壞：兩顆 CPU 同時進入過臨界區。',
    'act.undo': '復原',
    'act.clear': '清除',
    'panel.verify': '驗證器',
    'verify.intro': '自動探索所有執行與寫回的順序（共 {states} 個可到達狀態）。',
    'verify.introSc': '自動探索所有執行順序（共 {states} 個可到達狀態）。',
    'verify.outcomes': '可能的結果',
    'verify.bufferOnly': '有 store buffer 才會出現',
    'verify.exclusion': '互斥',
    'verify.holds': '在每種排程下都成立',
    'verify.broken': '某些排程會破壞它',
    'verify.show': '顯示會破壞它的排程',
    'verify.sbHint':
      '在循序一致性下 0/0 不可能：先執行的 store 一定會被另一顆 CPU 的 load 看到。有了 store buffer，它就變得可能。',
    'verify.sbHintFence':
      '在循序一致性下 0/0 不可能：先執行的 store 一定會被另一顆 CPU 的 load 看到。store buffer 會讓它變得可能，而 mfence 又把它排除了。',
    'verify.mpHint':
      '在 x86 上 store 依程式順序變得可見，所以 r1 = 1 而 r2 = 0 永遠不會發生。ARM 與 POWER 則允許它，除非使用 fence 或 release/acquire。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
