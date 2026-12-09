import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'marker.pretend': 'Pretend allocation',
    'start.safety': 'Safety check of the current state. Available = ({avail}).',
    'start.request':
      'P{n} requests ({req}). Available = ({avail}). First two quick checks, then a pretend allocation and a safety check.',
    'req.exceeds':
      'Request ({req}) exceeds P{n}’s remaining Need ({need}): the process has broken its own declared maximum. This is an error, not a wait.',
    'req.unavailable':
      'Request ({req}) ≰ Available ({avail}): P{n} must wait until resources are released.',
    'req.ok':
      'Request ({req}) ≤ Need ({need}) and ≤ Available ({avail}): both checks pass. The resources exist, but is it safe to hand them over?',
    'req.pretend':
      'Pretend to allocate: Available = ({avail}); P{n} now holds ({alloc}) and still needs ({need}). Run the safety algorithm on this state.',
    'safety.init': 'Safety algorithm: Work = ({work}), every process is unfinished.',
    'scan.fail':
      'P{n}: Need ({need}) is not ≤ Work ({work}). It cannot finish yet; try the next process.',
    'scan.ok':
      'P{n}: Need ({need}) ≤ Work ({work}). It can run to completion and release ({release}): Work = ({newWork}). Start again from the first unfinished process.',
    'scan.okLast':
      'P{n}: Need ({need}) ≤ Work ({work}). It can run to completion and release ({release}): Work = ({newWork}). That was the last unfinished process.',
    'scan.failLast':
      'P{n}: Need ({need}) is not ≤ Work ({work}). It cannot finish either: no unfinished process can finish.',
    'end.safe': 'Every process can finish: the state is SAFE. Safe sequence: {seq}.',
    'end.unsafe':
      'No unfinished process ({stuck}) can proceed with the available resources: the state is UNSAFE. A deadlock is possible, though not certain.',
    'end.granted': 'The pretended state is safe (sequence {seq}), so the request is GRANTED.',
    'end.deniedUnsafe':
      'The pretended state is unsafe (stuck: {stuck}), so the request is DENIED: the allocation is rolled back and the process waits.',
    'end.deniedUnsafeZero':
      'The request asks for nothing, so it changes nothing — but the current state is already unsafe (stuck: {stuck}), so it is DENIED and the process waits.',
    'end.exceeds': 'Request denied: P{n} exceeded its declared maximum.',
    'end.wait': 'Request not granted now: P{n} waits.',
    'mx.alloc': 'Allocation',
    'mx.max': 'Max',
    'mx.need': 'Need = Max − Allocation',
    'mx.avail': 'Available',
    'mx.work': 'Work',
    'mx.proc': 'Process',
    'mx.requester': 'requests',
    'order.title': 'Safe sequence so far',
    'order.none': 'none yet',
    'order.titleFinal': 'Safe sequence',
    'order.titleStuck': 'Processes that could finish',
    'order.noneStuck': 'none (no safe sequence exists)',
    'order.notRun': 'not checked',
    'verdict.safe': 'Safe state',
    'verdict.unsafe': 'Unsafe state',
    'verdict.granted': 'Request granted',
    'verdict.denied-exceeds': 'Request denied: exceeds maximum',
    'verdict.denied-unavailable': 'Request must wait: not enough available',
    'verdict.denied-unsafe': 'Request denied: would be unsafe',
    'in.counts': 'Size',
    'in.processes': 'Processes (1–6)',
    'in.resources': 'Resource types (1–4)',
    'in.available': 'Available',
    'in.matrix': 'Allocation and Max',
    'in.alloc': '{p} allocation of {r}',
    'in.maxCell': '{p} maximum of {r}',
    'in.availCell': 'Available {r}',
    'in.request': 'Test a request',
    'in.requestOn': 'Let a process request resources',
    'in.allocShort': 'Alloc',
    'in.maxShort': 'Max',
    'in.process': 'Requesting process',
    'in.reqCell': 'Request for {r}',
    'in.hint': 'Max is raised to Allocation if you type something smaller. Values 0–20.',
    'predict.q': 'Safety scan reaches P{n}: can P{n} finish with Work?',
    'predict.yes': 'Yes (Need ≤ Work)',
    'predict.no': 'No (Need ≰ Work)',
  },
  'zh-TW': {
    'marker.pretend': '試行配置',
    'start.safety': '檢查目前狀態是否安全。Available = ({avail})。',
    'start.request':
      'P{n} 請求 ({req})。Available = ({avail})。先做兩項快速檢查，再試行配置並做安全性檢查。',
    'req.exceeds':
      '請求 ({req}) 超過 P{n} 剩餘的 Need ({need})：行程違反了自己宣告的最大需求。這是錯誤，不是等待。',
    'req.unavailable': '請求 ({req}) 不 ≤ Available ({avail})：P{n} 必須等到資源被釋放。',
    'req.ok':
      '請求 ({req}) ≤ Need ({need}) 且 ≤ Available ({avail})：兩項檢查都通過。資源是有的，但交出去安全嗎？',
    'req.pretend':
      '試行配置：Available = ({avail})；P{n} 現在持有 ({alloc})，還需要 ({need})。對這個狀態執行安全性演算法。',
    'safety.init': '安全性演算法：Work = ({work})，所有行程都尚未完成。',
    'scan.fail': 'P{n}：Need ({need}) 不 ≤ Work ({work})，目前無法完成；試下一個行程。',
    'scan.ok':
      'P{n}：Need ({need}) ≤ Work ({work})。它能執行到結束並釋放 ({release})：Work = ({newWork})。再從第一個未完成的行程重新找起。',
    'scan.okLast':
      'P{n}：Need ({need}) ≤ Work ({work})。它能執行到結束並釋放 ({release})：Work = ({newWork})。這是最後一個未完成的行程。',
    'scan.failLast':
      'P{n}：Need ({need}) 不 ≤ Work ({work})，它也無法完成：沒有任何未完成的行程能完成。',
    'end.safe': '每個行程都能完成：狀態是安全的（SAFE）。安全序列：{seq}。',
    'end.unsafe':
      '剩下的行程（{stuck}）都無法用現有資源繼續：狀態是不安全的（UNSAFE）。可能發生死結，但不一定會發生。',
    'end.granted': '試行配置後的狀態是安全的（序列 {seq}），所以核准（GRANTED）這個請求。',
    'end.deniedUnsafe':
      '試行配置後的狀態不安全（卡住：{stuck}），所以拒絕（DENIED）：配置還原，行程繼續等待。',
    'end.deniedUnsafeZero':
      '這個請求什麼都沒要，所以不會改變任何東西；但目前的狀態本身已經不安全（卡住：{stuck}），所以拒絕（DENIED），行程繼續等待。',
    'end.exceeds': '請求被拒絕：P{n} 超過了自己宣告的最大需求。',
    'end.wait': '目前無法核准：P{n} 必須等待。',
    'mx.alloc': 'Allocation（已配置）',
    'mx.max': 'Max（最大需求）',
    'mx.need': 'Need = Max − Allocation',
    'mx.avail': 'Available（可用）',
    'mx.work': 'Work',
    'mx.proc': '行程',
    'mx.requester': '請求者',
    'order.title': '目前找到的安全序列',
    'order.none': '尚無',
    'order.titleFinal': '安全序列',
    'order.titleStuck': '能完成的行程',
    'order.noneStuck': '沒有（不存在安全序列）',
    'order.notRun': '沒有檢查',
    'verdict.safe': '安全狀態',
    'verdict.unsafe': '不安全狀態',
    'verdict.granted': '請求核准',
    'verdict.denied-exceeds': '請求拒絕：超過最大需求',
    'verdict.denied-unavailable': '請求需等待：可用資源不足',
    'verdict.denied-unsafe': '請求拒絕：會變成不安全',
    'in.counts': '大小',
    'in.processes': '行程數（1–6）',
    'in.resources': '資源種類（1–4）',
    'in.available': 'Available（可用）',
    'in.matrix': 'Allocation 與 Max',
    'in.alloc': '{p} 的 {r} 已配置量',
    'in.maxCell': '{p} 的 {r} 最大需求',
    'in.availCell': 'Available {r}',
    'in.request': '測試資源請求',
    'in.requestOn': '讓某個行程提出資源請求',
    'in.allocShort': 'Allocation',
    'in.maxShort': 'Max',
    'in.process': '提出請求的行程',
    'in.reqCell': '對 {r} 的請求量',
    'in.hint': '若輸入的 Max 小於 Allocation，會自動提高到 Allocation。數值範圍 0–20。',
    'predict.q': '安全性掃描檢查 P{n}：目前 Work 足以讓 P{n} 完成嗎？',
    'predict.yes': '可以（Need ≤ Work）',
    'predict.no': '不行（Need ≰ Work）',
  },
});

export type StringKey = keyof (typeof strings)['en'];
