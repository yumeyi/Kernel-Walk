import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'n.init': 'Memory of {total} KB. Allocate, free and compact to see how the holes change.',
    'n.allocFirst':
      '{id} asks for {size} KB (reserved: {need} KB). First fit takes the lowest-addressed hole that is big enough: the one at address {at} ({hole} KB); the rest ({left} KB) stays a hole.',
    'n.allocFirstExact':
      '{id} asks for {size} KB (reserved: {need} KB). First fit takes the lowest-addressed hole that is big enough: the one at address {at} ({hole} KB), which it fills exactly, so no hole is left there.',
    'n.allocBest':
      '{id} asks for {size} KB (reserved: {need} KB). Best fit takes the smallest of the {n} holes that are big enough: the one at address {at} ({hole} KB); the rest ({left} KB) stays a hole.',
    'n.allocBest.one':
      '{id} asks for {size} KB (reserved: {need} KB). Best fit takes the only hole that is big enough: the one at address {at} ({hole} KB); the rest ({left} KB) stays a hole.',
    'n.allocBestExact':
      '{id} asks for {size} KB (reserved: {need} KB). Best fit takes the smallest of the {n} holes that are big enough: the one at address {at} ({hole} KB), which it fills exactly, so no hole is left there.',
    'n.allocBestExact.one':
      '{id} asks for {size} KB (reserved: {need} KB). Best fit takes the only hole that is big enough: the one at address {at} ({hole} KB), which it fills exactly, so no hole is left there.',
    'n.allocWorst':
      '{id} asks for {size} KB (reserved: {need} KB). Worst fit takes the largest of the {n} holes that are big enough: the one at address {at} ({hole} KB); the rest ({left} KB) stays a hole.',
    'n.allocWorst.one':
      '{id} asks for {size} KB (reserved: {need} KB). Worst fit takes the only hole that is big enough: the one at address {at} ({hole} KB); the rest ({left} KB) stays a hole.',
    'n.allocWorstExact':
      '{id} asks for {size} KB (reserved: {need} KB). Worst fit takes the largest of the {n} holes that are big enough: the one at address {at} ({hole} KB), which it fills exactly, so no hole is left there.',
    'n.allocWorstExact.one':
      '{id} asks for {size} KB (reserved: {need} KB). Worst fit takes the only hole that is big enough: the one at address {at} ({hole} KB), which it fills exactly, so no hole is left there.',
    'n.allocNext':
      '{id} asks for {size} KB (reserved: {need} KB). Next fit searches from address {from} and chooses the hole at address {at} ({hole} KB); the rest ({left} KB) stays a hole.',
    'n.allocExactNext':
      '{id} asks for {size} KB (reserved: {need} KB). Next fit searches from address {from} and chooses the hole at address {at} ({hole} KB), which it fills exactly.',
    'n.allocNextInside':
      '{id} asks for {size} KB (reserved: {need} KB). Next fit starts with the hole that contains address {from} (it begins at {at}, {hole} KB) and chooses it; the rest ({left} KB) stays a hole.',
    'n.allocExactNextInside':
      '{id} asks for {size} KB (reserved: {need} KB). Next fit starts with the hole that contains address {from} (it begins at {at}, {hole} KB) and chooses it, which it fills exactly.',
    'n.allocNextWrap':
      '{id} asks for {size} KB (reserved: {need} KB). Next fit searches from address {from}, finds no hole big enough up to the end and wraps around to the hole at address {at} ({hole} KB); the rest ({left} KB) stays a hole.',
    'n.allocExactNextWrap':
      '{id} asks for {size} KB (reserved: {need} KB). Next fit searches from address {from}, finds no hole big enough up to the end and wraps around to the hole at address {at} ({hole} KB), which it fills exactly.',
    'n.dup': '{id} already has memory. Nothing changes.',
    'n.noFree': '{id} owns no memory. Nothing changes.',
    'n.free': '{id} releases {size} KB. No neighboring hole, so it becomes a new hole.',
    'n.freeMerge':
      '{id} releases {size} KB and the new hole merges with its neighbors into one hole of {merged} KB.',
    'n.freeMergeOne':
      '{id} releases {size} KB and the new hole merges with the neighboring hole into one hole of {merged} KB.',
    'n.failFull':
      '{id} needs {need} KB, but the free memory totals only {free} KB: the request fails.',
    'n.failFragmented':
      '{id} needs {need} KB. Free memory totals {free} KB, but no single hole is big enough: external fragmentation. Compaction would help.',
    'n.compactNone':
      'Compaction: the blocks are already packed at the low addresses, so nothing moves; the free space is one hole of {hole} KB.',
    'n.compactFull':
      'Compaction: memory is completely allocated, so there is no free space to gather.',
    'n.compactEmpty':
      'Compaction: no blocks are allocated, so there is nothing to move; all {hole} KB are one hole.',
    'n.compact':
      'Compaction: every block slides to the low addresses ({moved} KB are copied) and the free space becomes one hole of {hole} KB.',
    'policy.label': 'Placement policy',
    'policy.first': 'First fit',
    'policy.best': 'Best fit',
    'policy.worst': 'Worst fit',
    'policy.next': 'Next fit',
    'gran.label': 'Allocation unit (KB)',
    'map.label':
      'Memory map from address 0 to {total} KB. Allocated blocks are colored, free holes are hatched.',
    'map.hole': 'hole',
    'holes.title': 'Holes',
    'holes.none': 'no holes',
    'holes.row': '{size} KB at {start}',
    'ctl.size': 'Request size (KB)',
    'ctl.alloc': 'Allocate {id}',
    'ctl.free': 'Free',
    'ctl.freeWhich': 'Process to free',
    'ctl.compact': 'Compact',
    'ctl.undo': 'Undo',
    'ctl.clear': 'Clear',
    'm.free': 'Free',
    'm.largest': 'Largest hole',
    'm.holes': 'Holes',
    'm.external': 'External fragmentation (free − largest hole)',
    'm.internal': 'Internal fragmentation',
    'm.failures': 'Failed requests',
    'm.ratio': 'Holes per block',
    'm.unit': 'KB',
    'panel.compare': 'Compare',
    'cmp.policy': 'Policy',
    'cmp.failures': 'Failed',
    'cmp.largest': 'Largest hole',
    'cmp.holes': 'Holes',
    'cmp.note': 'The same layout and request list replayed under each policy.',
    fifty:
      'Knuth’s 50% rule: with N allocated blocks, about N/2 holes are expected; if holes are on average as large as blocks, roughly one third of memory can be lost to fragmentation.',
    'mark.fail': 'Alloc failed',
    'predict.q': 'Which hole will {id} ({need} KB) get under {policy}?',
    'predict.qNext':
      'Which hole will {id} ({need} KB) get under {policy}, searching from the hole that contains or follows address {from}?',
    'map.pointer': 'next fit starts at {at}',
    'predict.hole': '@ {at} ({size} KB)',
    'predict.fail': 'Fails (no hole fits)',
  },
  'zh-TW': {
    'n.init': '記憶體共 {total} KB。請配置、釋放與緊縮，觀察空洞如何變化。',
    'n.allocFirst':
      '{id} 要求 {size} KB（實際保留 {need} KB）。First fit 選位址最低、夠大的空洞：位於位址 {at} 的空洞（{hole} KB）；剩下的 {left} KB 仍是空洞。',
    'n.allocFirstExact':
      '{id} 要求 {size} KB（實際保留 {need} KB）。First fit 選位址最低、夠大的空洞：位於位址 {at} 的空洞（{hole} KB），剛好填滿，那裡不再有空洞。',
    'n.allocBest':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Best fit 在 {n} 個夠大的空洞中選最小的：位於位址 {at} 的空洞（{hole} KB）；剩下的 {left} KB 仍是空洞。',
    'n.allocBest.one':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Best fit 選唯一夠大的空洞：位於位址 {at} 的空洞（{hole} KB）；剩下的 {left} KB 仍是空洞。',
    'n.allocBestExact':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Best fit 在 {n} 個夠大的空洞中選最小的：位於位址 {at} 的空洞（{hole} KB），剛好填滿，那裡不再有空洞。',
    'n.allocBestExact.one':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Best fit 選唯一夠大的空洞：位於位址 {at} 的空洞（{hole} KB），剛好填滿，那裡不再有空洞。',
    'n.allocWorst':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Worst fit 在 {n} 個夠大的空洞中選最大的：位於位址 {at} 的空洞（{hole} KB）；剩下的 {left} KB 仍是空洞。',
    'n.allocWorst.one':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Worst fit 選唯一夠大的空洞：位於位址 {at} 的空洞（{hole} KB）；剩下的 {left} KB 仍是空洞。',
    'n.allocWorstExact':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Worst fit 在 {n} 個夠大的空洞中選最大的：位於位址 {at} 的空洞（{hole} KB），剛好填滿，那裡不再有空洞。',
    'n.allocWorstExact.one':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Worst fit 選唯一夠大的空洞：位於位址 {at} 的空洞（{hole} KB），剛好填滿，那裡不再有空洞。',
    'n.allocNext':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Next fit 從位址 {from} 開始找，選擇位於位址 {at} 的空洞（{hole} KB）；剩下的 {left} KB 仍是空洞。',
    'n.allocExactNext':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Next fit 從位址 {from} 開始找，選擇位於位址 {at} 的空洞（{hole} KB），剛好填滿。',
    'n.allocNextInside':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Next fit 從包含位址 {from} 的那個空洞（起點 {at}，{hole} KB）開始找，就選它；剩下的 {left} KB 仍是空洞。',
    'n.allocExactNextInside':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Next fit 從包含位址 {from} 的那個空洞（起點 {at}，{hole} KB）開始找，就選它，剛好填滿。',
    'n.allocNextWrap':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Next fit 從位址 {from} 開始找，到結尾都沒有夠大的空洞，於是繞回開頭，選擇位於位址 {at} 的空洞（{hole} KB）；剩下的 {left} KB 仍是空洞。',
    'n.allocExactNextWrap':
      '{id} 要求 {size} KB（實際保留 {need} KB）。Next fit 從位址 {from} 開始找，到結尾都沒有夠大的空洞，於是繞回開頭，選擇位於位址 {at} 的空洞（{hole} KB），剛好填滿。',
    'n.dup': '{id} 已經有記憶體了，狀態沒有改變。',
    'n.noFree': '{id} 沒有占用任何記憶體，狀態沒有改變。',
    'n.free': '{id} 釋放 {size} KB。旁邊沒有空洞，所以成為一個新的空洞。',
    'n.freeMerge': '{id} 釋放 {size} KB，新空洞與兩側的空洞合併成一個 {merged} KB 的空洞。',
    'n.freeMergeOne': '{id} 釋放 {size} KB，新空洞與相鄰的空洞合併成一個 {merged} KB 的空洞。',
    'n.failFull': '{id} 需要 {need} KB，但總共只剩 {free} KB 空閒：請求失敗。',
    'n.failFragmented':
      '{id} 需要 {need} KB。總共有 {free} KB 空閒，但沒有任何單一空洞夠大：這就是外部碎片。緊縮可以解決。',
    'n.compactNone':
      '緊縮：區塊已經緊密排在低位址，沒有東西需要搬移；空閒空間是一個 {hole} KB 的空洞。',
    'n.compactFull': '緊縮：記憶體已全部配置，沒有空閒空間可以集中。',
    'n.compactEmpty': '緊縮：沒有任何已配置的區塊，不需要搬移；全部 {hole} KB 是一個空洞。',
    'n.compact':
      '緊縮：所有區塊滑向低位址（複製了 {moved} KB），空閒空間合併成一個 {hole} KB 的空洞。',
    'policy.label': '配置策略',
    'policy.first': 'First fit',
    'policy.best': 'Best fit',
    'policy.worst': 'Worst fit',
    'policy.next': 'Next fit',
    'gran.label': '配置單位（KB）',
    'map.label': '從位址 0 到 {total} KB 的記憶體圖。已配置的區塊有顏色，空洞以斜線表示。',
    'map.hole': '空洞',
    'holes.title': '空洞',
    'holes.none': '沒有空洞',
    'holes.row': '位址 {start}、{size} KB',
    'ctl.size': '請求大小（KB）',
    'ctl.alloc': '配置 {id}',
    'ctl.free': '釋放',
    'ctl.freeWhich': '要釋放的行程',
    'ctl.compact': '緊縮',
    'ctl.undo': '復原',
    'ctl.clear': '清除',
    'm.free': '空閒',
    'm.largest': '最大空洞',
    'm.holes': '空洞數',
    'm.external': '外部碎片（空閒總量 − 最大空洞）',
    'm.internal': '內部碎片',
    'm.failures': '失敗的請求',
    'm.ratio': '每個區塊的空洞數',
    'm.unit': 'KB',
    'panel.compare': '比較',
    'cmp.policy': '策略',
    'cmp.failures': '失敗',
    'cmp.largest': '最大空洞',
    'cmp.holes': '空洞數',
    'cmp.note': '同樣的初始配置與請求清單，在每種策略下重播。',
    fifty:
      'Knuth 的 50% 法則：有 N 個已配置區塊時，預期約有 N/2 個空洞；若空洞平均和區塊一樣大，大約三分之一的記憶體可能因碎片而損失。',
    'mark.fail': '配置失敗',
    'predict.q': '在 {policy} 策略下，{id}（需求 {need} KB）會配置到哪裡？',
    'predict.qNext':
      '在 {policy} 策略下，從包含位址 {from} 或緊接在它之後的空洞開始找，{id}（需求 {need} KB）會配置到哪裡？',
    'map.pointer': 'next fit 從 {at} 開始找',
    'predict.hole': '位址 {at}（{size} KB）',
    'predict.fail': '失敗（沒有夠大的空洞）',
  },
});

export type StringKey = keyof (typeof strings)['en'];
