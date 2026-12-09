import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'n.init':
      'A stack A → B → C. T1 wants to pop once; T2 will pop twice and then push A back. Choose who runs the next step.',
    'n.loadHead': '{who} reads head: old = {old} (version {tag}).',
    'n.loadHeadPlain': '{who} reads head: old = {old}.',
    'n.empty': '{who} sees an empty stack and returns.',
    'n.notEmpty': '{who}: the stack is not empty, continue.',
    'n.loadNext': '{who} reads next = {old}->next = {next}.',
    'n.loadNextFreed':
      '{who} reads next = {old}->next = {next} from a node that has been freed in the meantime.',
    'n.casOk':
      '{who}: CAS(head, {old}, {next}) succeeds: head becomes {next} and {old} is popped and freed.',
    'n.casAba':
      '{who}: CAS(head, {old}, {next}) succeeds because head is {old} again, but the stack changed completely in between (ABA).',
    'n.casAbaBenign':
      '{who}: CAS(head, {old}, {next}) succeeds because head is {old} again (ABA). The stack changed in between, but {who} read {old}->next = {next} after the change, so the pop is still correct this time.',
    'n.casFail':
      '{who}: CAS fails: {who} read {old} at version {oldTag}, but head is now {head} at version {tag}. {who} starts over.',
    'n.casFailPlain': '{who}: CAS fails: head is {head}, not what {who} read. {who} starts over.',
    'n.reuse':
      '{who} allocates a node and (as this demo assumes) the allocator hands back the block of {node}, freed a moment ago: the same address again.',
    'n.setNext': '{who} sets {node}->next = {next}.',
    'n.pushOk': '{who}: CAS succeeds, {node} is the new head.',
    'n.corruptDangling':
      'The head now points to a node that was already popped and freed: the stack is corrupted (a dangling pointer).',
    'n.corruptCycle': 'The stack now contains a cycle: it is corrupted.',
    'n.casAbaDangling':
      '{who}: CAS(head, {old}, {next}) succeeds because head is {old} again (ABA). But {next} was popped and freed in between, so head now points to freed memory: the stack is corrupted.',
    'n.casAbaCycle':
      '{who}: CAS(head, {old}, {next}) succeeds because head is {old} again (ABA), but the stack changed in between: it now contains a cycle and is corrupted.',
    'n.done': '{who} has finished its operations. Nothing changes.',
    'mode.label': 'CAS compares',
    'mode.plain': 'the pointer only',
    'mode.tagged': 'pointer + version tag',
    'heap.title': 'Heap and stack',
    'heap.head': 'head',
    'heap.node': 'node {name}',
    'heap.freed': 'freed',
    'heap.next': 'next',
    'heap.chain': 'The stack as seen from head',
    'heap.empty': 'empty',
    // leading space: follows the last node name; zh uses a full-width bracket instead
    'heap.dangling': ' (freed)',
    'thread.regs': 'registers',
    'thread.code': 'Code of {who}',
    'thread.step': 'Step {who}',
    'thread.finished': 'finished',
    'thread.retries': 'CAS failures so far: {n}',
    'banner.dangling': 'Corrupted: head points to a freed node.',
    'banner.cycle': 'Corrupted: the stack contains a cycle.',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'panel.verify': 'Verifier',
    'verify.intro':
      'Every interleaving of T1’s pop and T2’s pop, pop, push, explored automatically ({states} reachable states).',
    'verify.corruption': 'The stack can become corrupted',
    'verify.yes': 'yes',
    'verify.no': 'no',
    'verify.show': 'Show a corrupting schedule',
    'verify.completes': 'Some schedule completes all operations correctly',
  },
  'zh-TW': {
    'n.init':
      'stack A → B → C。T1 要 pop 一次；T2 要 pop 兩次，然後把 A push 回去。請選擇下一步由誰執行。',
    'n.loadHead': '{who} 讀取 head：old = {old}（版本 {tag}）。',
    'n.loadHeadPlain': '{who} 讀取 head：old = {old}。',
    'n.empty': '{who} 看到空 stack，直接返回。',
    'n.notEmpty': '{who}：stack 不是空的，繼續。',
    'n.loadNext': '{who} 讀取 next = {old}->next = {next}。',
    'n.loadNextFreed': '{who} 讀取 next = {old}->next = {next}，但這個節點這段時間已經被釋放了。',
    'n.casOk': '{who}：CAS(head, {old}, {next}) 成功：head 變成 {next}，{old} 被彈出並釋放。',
    'n.casAba':
      '{who}：CAS(head, {old}, {next}) 成功，因為 head 又是 {old}；但 stack 在這段時間已經完全變了（ABA）。',
    'n.casAbaBenign':
      '{who}：CAS(head, {old}, {next}) 成功，因為 head 又是 {old}（ABA）。stack 在這段時間變過，但 {who} 是在變動之後才讀取 {old}->next = {next}，所以這次的彈出仍然正確。',
    'n.casFail':
      '{who}：CAS 失敗：{who} 讀到的是版本 {oldTag} 的 {old}，但 head 現在是版本 {tag} 的 {head}。{who} 重新開始。',
    'n.casFailPlain': '{who}：CAS 失敗：head 是 {head}，與 {who} 讀到的不同。{who} 重新開始。',
    'n.reuse':
      '{who} 配置一個節點，而（本示範假設）配置器交還剛被釋放的 {node} 那塊記憶體：又是同一個位址。',
    'n.setNext': '{who} 設定 {node}->next = {next}。',
    'n.pushOk': '{who}：CAS 成功，{node} 成為新的 head。',
    'n.corruptDangling': 'head 現在指向一個已經被彈出並釋放的節點：stack 被破壞了（懸空指標）。',
    'n.corruptCycle': 'stack 現在含有一個環：它被破壞了。',
    'n.casAbaDangling':
      '{who}：CAS(head, {old}, {next}) 成功，因為 head 又是 {old}（ABA）。但 {next} 在這段時間已被彈出並釋放，所以 head 現在指向已釋放的記憶體：stack 被破壞了。',
    'n.casAbaCycle':
      '{who}：CAS(head, {old}, {next}) 成功，因為 head 又是 {old}（ABA）；但 stack 在這段時間已經變了，現在含有一個環，被破壞了。',
    'n.done': '{who} 已經完成它的操作，狀態沒有改變。',
    'mode.label': 'CAS 比較的是',
    'mode.plain': '只有指標',
    'mode.tagged': '指標 + 版本標籤',
    'heap.title': 'Heap 與 stack',
    'heap.head': 'head',
    'heap.node': '節點 {name}',
    'heap.freed': '已釋放',
    'heap.next': 'next',
    'heap.chain': '從 head 看到的 stack',
    'heap.empty': '空',
    'heap.dangling': '（已釋放）',
    'thread.regs': '暫存器',
    'thread.code': '{who} 的程式',
    'thread.step': '執行 {who} 一步',
    'thread.finished': '已完成',
    'thread.retries': '目前為止 CAS 失敗次數：{n}',
    'banner.dangling': 'stack 被破壞：head 指向已釋放的節點。',
    'banner.cycle': 'stack 被破壞：stack 含有環。',
    'act.undo': '復原',
    'act.clear': '清除',
    'panel.verify': '驗證器',
    'verify.intro':
      '自動探索 T1 的 pop 與 T2 的 pop、pop、push 所有的交錯方式（共 {states} 個可到達狀態）。',
    'verify.corruption': 'Stack 可能被破壞',
    'verify.yes': '是',
    'verify.no': '否',
    'verify.show': '顯示會破壞 stack 的排程',
    'verify.completes': '有排程能正確完成所有操作',
  },
});

export type StringKey = keyof (typeof strings)['en'];
