import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'n.init':
      'Both processes are at the start of their entry section. Choose which one executes its next step.',
    'n.set': 'P{n} writes {name} = {v}.',
    'n.read': 'P{n} reads the other process’s ticket into its private variable t = {v}.',
    'n.pass': 'P{n} evaluates `{code}`: the wait condition is false, so P{n} moves on.',
    'n.spin': 'P{n} evaluates `{code}`: the process has to keep waiting. Nothing changes.',
    'n.spinIdle':
      'P{n} evaluates `{code}`: it has to keep waiting, although P{m} is idle in its remainder section and does not want the critical section. Progress is violated.',
    'n.enterCs': 'P{n} passes its entry section and is now in the critical section.',
    'n.setEnterCs':
      'P{n} writes {name} = {v}: that was the last line of its entry section, so P{n} is now in the critical section.',
    'n.leaveCs': 'P{n} finishes its critical section.',
    'n.rem': 'P{n} finishes its remainder section and wants to enter again.',
    'n.violation':
      'P{n} enters the critical section while the other process is already inside: mutual exclusion is violated!',
    'n.setViolation':
      'P{n} writes {name} = {v} and so enters the critical section while the other process is already inside: mutual exclusion is violated!',
    'algo.label': 'Algorithm',
    'algo.turn': 'Strict alternation',
    'algo.flag-first': 'Flag, then wait',
    'algo.check-first': 'Wait, then flag',
    'algo.peterson': 'Peterson',
    'algo.bakery': 'Bakery (2 processes)',
    'algo.bakery-broken': 'Bakery without choosing',
    'section.entry': 'entry',
    'section.cs': 'critical section',
    'section.exit': 'exit',
    'section.rem': 'remainder',
    'proc.title': 'Process P{n}',
    'proc.step': 'Step P{n}',
    'proc.spinning': 'waiting',
    'vars.title': 'Shared variables',
    'banner.violation':
      'Mutual exclusion violated: both processes entered the critical section at once.',
    'banner.stuck': 'Deadlock: both processes wait for each other forever.',
    'banner.idle':
      'Progress violated: the idle P{m} blocks P{n}. P{n} can enter only after P{m} runs again.',
    'banner.entered': 'Critical sections completed: P0 {a}, P1 {b}',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'panel.verify': 'Verifier',
    'verify.intro':
      'The verifier tries every possible interleaving of the two processes ({states} reachable states).',
    'verify.ticketBound':
      'Bakery tickets can grow without limit; the search ignores states where a ticket exceeds {n}.',
    'verify.truncated':
      'The search stopped early because the state space is large; the results cover only what was explored.',
    'verify.me': 'Mutual exclusion',
    'verify.deadlock': 'No deadlock',
    'verify.progress': 'Progress',
    'verify.meHelp': 'never both in the critical section',
    'verify.deadlockHelp': 'never both stuck waiting',
    'verify.progressHelp':
      'an idle process cannot block the other, and the decision is never postponed forever',
    'verify.ok': 'holds',
    'verify.fail': 'violated',
    'verify.show': 'Show counterexample',
    'verify.bounded':
      'Bounded waiting is not checked automatically: it needs an assumption that every process eventually gets to run. Peterson’s algorithm and the bakery algorithm provide it.',
  },
  'zh-TW': {
    'n.init': '兩個行程都在進入區的開頭。請選擇由哪一個執行下一步。',
    'n.set': 'P{n} 寫入 {name} = {v}。',
    'n.read': 'P{n} 讀取對方的號碼，存進自己的私有變數 t = {v}。',
    'n.pass': 'P{n} 判斷 `{code}`：等待條件為假，所以 P{n} 繼續往下。',
    'n.spin': 'P{n} 判斷 `{code}`：必須繼續等待。狀態沒有改變。',
    'n.spinIdle':
      'P{n} 判斷 `{code}`：必須繼續等待，可是 P{m} 停在剩餘區，根本不想進入臨界區。前進性被破壞了。',
    'n.enterCs': 'P{n} 通過進入區，現在進入了臨界區。',
    'n.setEnterCs': 'P{n} 寫入 {name} = {v}：這是進入區的最後一行，所以 P{n} 現在進入了臨界區。',
    'n.leaveCs': 'P{n} 完成臨界區。',
    'n.rem': 'P{n} 完成剩餘區，又想再次進入。',
    'n.violation': 'P{n} 在對方已經位於臨界區時也進入了臨界區：互斥被破壞了！',
    'n.setViolation':
      'P{n} 寫入 {name} = {v}，於是在對方已經位於臨界區時也進入了臨界區：互斥被破壞了！',
    'algo.label': '演算法',
    'algo.turn': '嚴格輪替',
    'algo.flag-first': '先舉旗再等待',
    'algo.check-first': '先等待再舉旗',
    'algo.peterson': 'Peterson',
    'algo.bakery': 'Bakery（兩個行程）',
    'algo.bakery-broken': '沒有 choosing 的 Bakery',
    'section.entry': '進入區',
    'section.cs': '臨界區',
    'section.exit': '離開區',
    'section.rem': '剩餘區',
    'proc.title': '行程 P{n}',
    'proc.step': '執行 P{n} 一步',
    'proc.spinning': '等待中',
    'vars.title': '共用變數',
    'banner.violation': '互斥條件曾被破壞：兩個行程同時進入過臨界區。',
    'banner.stuck': '死結：兩個行程互相等待，永遠不會前進。',
    'banner.idle': '前進性被破壞：閒置的 P{m} 擋住了 P{n}。要等 P{m} 再次執行，P{n} 才能進入。',
    'banner.entered': '已完成的臨界區次數：P0 {a}、P1 {b}',
    'act.undo': '復原',
    'act.clear': '清除',
    'panel.verify': '驗證器',
    'verify.intro': '驗證器會試過兩個行程所有可能的交錯方式（共 {states} 個可到達狀態）。',
    'verify.ticketBound': 'Bakery 的號碼理論上可以無限增長；搜尋時忽略號碼超過 {n} 的狀態。',
    'verify.truncated': '因為狀態空間太大，搜尋提前結束；結果只涵蓋已探索的部分。',
    'verify.me': '互斥',
    'verify.deadlock': '沒有死結',
    'verify.progress': '前進性',
    'verify.meHelp': '不會兩者同時在臨界區',
    'verify.deadlockHelp': '不會兩者同時卡住',
    'verify.progressHelp': '閒置的行程不會擋住另一個，且決定不會被無限期拖延',
    'verify.ok': '成立',
    'verify.fail': '被破壞',
    'verify.show': '顯示反例',
    'verify.bounded':
      '有限等待不會自動驗證：它需要「每個行程最終都會被排到執行」的假設。Peterson 演算法與 Bakery 演算法都能提供。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
