import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'start.noCycle':
      'The graph has no cycle, so there is no deadlock. Free instances: ({avail}). Step through to see the processes finish one after another.',
    'start.cycleSingle':
      'The graph has {cycles} cycles, and every resource on one of them has a single instance: such a cycle means deadlock for sure.',
    'start.cycleSingleOne':
      'The graph has {cycles} cycle and every resource on it has a single instance: such a cycle means deadlock for sure.',
    'start.cycleMulti':
      'The graph has {cycles} cycles, but each of them passes through a resource with several instances, so a cycle alone proves nothing. Run the reduction: free instances ({avail}).',
    'start.cycleMultiOne':
      'The graph has {cycles} cycle, but it passes through a resource with several instances, so a cycle alone proves nothing. Run the reduction: free instances ({avail}).',
    'reduce.ok':
      '{p} can have everything it is waiting for from the free instances. It finishes and releases {released}. Free instances: ({avail}).',
    'reduce.okNothing':
      '{p} holds nothing and waits for nothing, so it finishes. Free instances: ({avail}).',
    'reduce.okIdle':
      '{p} is waiting for nothing, so it finishes and releases {released}. Free instances: ({avail}).',
    'reduce.okReturn':
      '{p} can have everything it is waiting for from the free instances; it finishes and gives them back (it held nothing else). Free instances: ({avail}).',
    'end.deadlock': 'Nobody else can finish: {stuck} are deadlocked.',
    'end.deadlockNone': 'No process can finish: {stuck} are deadlocked.',
    'end.cycleSafe': 'Every process can finish, in the order shown: the cycle is not a deadlock.',
    'end.noCycle': 'Every process can finish: no deadlock.',
    'g.label':
      'Resource-allocation graph. Circles are processes, squares are resource types with one dot per instance. A dashed arrow P → R is a request, a solid arrow R → P is an assignment. Edges on a cycle are red.',
    'g.request': 'request',
    'g.assign': 'assignment',
    'g.cycle': 'on a cycle',
    'verdict.title': 'Verdict',
    'verdict.no-cycle': 'No cycle: no deadlock',
    'verdict.deadlock': 'Deadlock',
    'verdict.cycle-safe': 'Cycle, but no deadlock',
    'verdict.pending': 'Verdict: not decided yet',
    'verdict.explain.pending': 'Step through the reduction; the verdict appears on the last step.',
    'verdict.explain.no-cycle':
      'Without a cycle no process waits (directly or indirectly) for itself.',
    'verdict.explain.single':
      'Every resource on a cycle has one instance, and with single instances a cycle is both necessary and sufficient for deadlock.',
    'verdict.explain.multi':
      'Every cycle passes through a resource with several instances, and then a cycle is necessary but not sufficient: it depends on whether an instance on the cycle is free, or is held by a process that can finish and release it.',
    'cycles.title': 'Cycles found',
    'cycles.none': 'none',
    'in.counts': 'Instances per resource type',
    'in.processes': 'Processes (1–5)',
    'in.resources': 'Resource types (1–4)',
    'in.instances': 'Instances of {r}',
    'in.matrix': 'Holds and requests',
    'in.holds': 'holds {r}',
    'in.wants': 'wants {r}',
    'in.holdCell': '{p} holds {r}',
    'in.wantCell': '{p} requests {r}',
    'in.hint':
      'Assignments beyond the number of instances are dropped; a request cannot exceed the instances that remain for that process.',
    'panel.model': 'Graph',
    'order.title': 'Order in which processes finished',
    'order.none': 'nobody yet',
    'order.noneFinal': 'nobody',
  },
  'zh-TW': {
    'start.noCycle':
      '圖中沒有環，所以沒有死結。空閒實例：({avail})。逐步執行，看行程一個接一個完成。',
    'start.cycleSingle':
      '圖中有 {cycles} 個環，其中一個環上的每種資源都只有一個實例：這樣的環一定代表死結。',
    'start.cycleSingleOne':
      '圖中有 {cycles} 個環，環上的每種資源都只有一個實例：這樣的環一定代表死結。',
    'start.cycleMulti':
      '圖中有 {cycles} 個環，但每個環都經過有多個實例的資源，所以光有環並不能證明什麼。執行圖縮減：空閒實例 ({avail})。',
    'start.cycleMultiOne':
      '圖中有 {cycles} 個環，但它經過有多個實例的資源，所以光有環並不能證明什麼。執行圖縮減：空閒實例 ({avail})。',
    'reduce.ok':
      '{p} 所等待的一切都可以由空閒實例滿足。它完成並釋放 {released}。空閒實例：({avail})。',
    'reduce.okNothing': '{p} 什麼都沒持有、也不在等待任何東西，所以它完成。空閒實例：({avail})。',
    'reduce.okIdle': '{p} 不在等待任何東西，所以它完成並釋放 {released}。空閒實例：({avail})。',
    'reduce.okReturn':
      '{p} 所等待的一切都可以由空閒實例滿足；它完成後把它們還回來（它沒有持有其他東西）。空閒實例：({avail})。',
    'end.deadlock': '其餘的行程都無法完成：{stuck} 陷入死結。',
    'end.deadlockNone': '沒有任何行程能完成：{stuck} 陷入死結。',
    'end.cycleSafe': '每個行程都能完成，順序如圖所示：這個環不是死結。',
    'end.noCycle': '每個行程都能完成：沒有死結。',
    'g.label':
      '資源配置圖。圓形是行程，方形是資源種類，每個實例一個圓點。虛線箭頭 P → R 是請求，實線箭頭 R → P 是配置。位於環上的邊是紅色。',
    'g.request': '請求',
    'g.assign': '配置',
    'g.cycle': '在環上',
    'verdict.title': '結論',
    'verdict.no-cycle': '沒有環：沒有死結',
    'verdict.deadlock': '死結',
    'verdict.cycle-safe': '有環，但沒有死結',
    'verdict.pending': '結論：尚未判定',
    'verdict.explain.pending': '逐步執行圖縮減，最後一步會給出結論。',
    'verdict.explain.no-cycle': '沒有環，就沒有行程（直接或間接）在等待它自己。',
    'verdict.explain.single':
      '環上的每種資源都只有一個實例；只有單一實例時，環對死結而言既是必要條件，也是充分條件。',
    'verdict.explain.multi':
      '每個環都經過有多個實例的資源，這時環是必要但不充分的條件：要看環上的資源是否還有空閒實例，或持有實例的行程能否完成並釋放。',
    'cycles.title': '找到的環',
    'cycles.none': '無',
    'in.counts': '各資源的實例數',
    'in.processes': '行程數（1–5）',
    'in.resources': '資源種類（1–4）',
    'in.instances': '{r} 的實例數',
    'in.matrix': '持有與請求',
    'in.holds': '持有 {r}',
    'in.wants': '請求 {r}',
    'in.holdCell': '{p} 持有 {r}',
    'in.wantCell': '{p} 請求 {r}',
    'in.hint': '超過實例數的配置會被捨棄；請求數不能超過該行程還能取得的實例數。',
    'panel.model': '圖',
    'order.title': '行程完成的順序',
    'order.none': '尚無',
    'order.noneFinal': '沒有任何行程',
  },
});

export type StringKey = keyof (typeof strings)['en'];
