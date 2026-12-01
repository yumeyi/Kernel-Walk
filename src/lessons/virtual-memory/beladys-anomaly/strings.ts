import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.start':
      'Compare the memory of {n} frames with the memory of {k1} frames, reference by reference. A stack algorithm keeps the first set inside the second at all times.',
    'step.start.one':
      'Compare the memory of 1 frame with the memory of {k1} frames, reference by reference. A stack algorithm keeps the first set inside the second at all times.',
    'step.empty': 'No references: add some in the Inputs tab.',
    'step.bothHit': 'Reference {i}: page {p} is in memory in both cases: no fault.',
    'step.bothFault': 'Reference {i}: page {p} is missing in both memories: two faults.',
    'step.smallFault':
      'Reference {i}: page {p} is missing from the {k}-frame memory but present in the {k1}-frame memory: only the smaller memory faults.',
    'step.bigFault':
      'Reference {i}: page {p} is present in the {k}-frame memory but missing from the {k1}-frame memory: the larger memory faults and the smaller does not. Such an extra fault is possible only because inclusion broke; it adds up to Belady’s anomaly only if these extra faults outnumber the faults the larger memory saves over the whole string (compare the totals).',
    'step.violation':
      'Reference {i}: page {p}. The inclusion property is broken: {n} pages ({miss}) are in the {k}-frame memory but not in the {k1}-frame memory. The larger memory is not a superset any more, so it may fault where the smaller one does not. Faults so far: {sf} in the {k}-frame memory, {bf} in the {k1}-frame one.',
    'step.violation.one':
      'Reference {i}: page {p}. The inclusion property is broken: page {miss} is in the {k}-frame memory but not in the {k1}-frame memory. The larger memory is not a superset any more, so it may fault where the smaller one does not. Faults so far: {sf} in the {k}-frame memory, {bf} in the {k1}-frame one.',
    'step.bigFaultViolation':
      'Reference {i}: page {p} is present in the {k}-frame memory but missing from the {k1}-frame one: the larger memory faults and the smaller does not — an extra fault. It can, because inclusion is broken: the {k}-frame memory holds {miss}, which the {k1}-frame memory does not. Faults so far: {sf} in the {k}-frame memory, {bf} in the {k1}-frame one.',
    'algo.label': 'Policy',
    'algo.fifo': 'FIFO',
    'algo.lru': 'LRU',
    'algo.opt': 'OPT',
    'preset.label': 'Example',
    'chart.title': 'Page faults against the number of frames',
    'chart.x': 'Frames',
    'chart.y': 'Page faults',
    'table.title': 'Faults by number of frames',
    'table.algo': 'Policy',
    'table.up': 'more faults than with {n} frames',
    'table.up1': 'more faults than with 1 frame',
    'table.none': 'No anomaly: the curve never goes up.',
    'table.found': 'Anomaly with {frames} frames.',
    'inc.title': 'Memory contents after each reference',
    'inc.small': '{n} frames',
    'inc.small.one': '1 frame',
    'inc.big': '{k1} frames',
    'inc.fault': 'fault',
    'inc.hit': 'hit',
    'inc.missing': 'missing from the larger memory',
    'inc.empty': 'empty',
    'inc.next': 'next out',
    'inc.order': 'Pages are listed in eviction order: the first one is evicted next.',
    'inc.faults': 'faults so far: {n}',
    'in.pages': 'Reference string (page numbers 0–99, up to {max} of them)',
    'in.apply': 'Apply',
    'in.k': 'Compare k and k + 1 frames, k =',
    'in.find': 'Find a string with an anomaly',
    'in.found': 'Found after {n} random strings: FIFO shows the anomaly at {frames} frames.',
    'in.found.one': 'Found after 1 random string: FIFO shows the anomaly at {frames} frames.',
    'in.notFound': 'No anomalous string found in this search; try again.',
    'exp.title': 'Experiment',
    'exp.desc':
      '{strings} random strings of length {length} over {alphabet} pages, each run with 1–{maxFrames} frames. How many show the anomaly at least once?',
    'exp.count': '{n} of {total}',
    'mark.bigFault': 'Extra fault (larger memory)',
    'mark.violation': 'Inclusion broken',
  },
  'zh-TW': {
    'step.start':
      '逐次參照比較 {n} 個 frame 的記憶體與 {k1} 個 frame 的記憶體。stack 演算法會讓前者隨時都包含在後者之內。',
    'step.empty': '沒有任何參照：請到「輸入」頁籤加入。',
    'step.bothHit': '第 {i} 次參照：page {p} 在兩種記憶體中都有：沒有錯誤。',
    'step.bothFault': '第 {i} 次參照：page {p} 在兩種記憶體中都沒有：兩次錯誤。',
    'step.smallFault':
      '第 {i} 次參照：page {p} 在 {k} 個 frame 時不在記憶體中，在 {k1} 個 frame 時卻在：只有較小的記憶體發生錯誤。',
    'step.bigFault':
      '第 {i} 次參照：page {p} 在 {k} 個 frame 時在記憶體中，在 {k1} 個 frame 時卻不在：較大的記憶體發生錯誤，較小的卻沒有。這種多出來的錯誤只有在包含性質被破壞時才會發生；要等整串參照中這類錯誤多過較大記憶體省下的錯誤，才構成 Belady 異常（請比較累計次數）。',
    'step.violation':
      '第 {i} 次參照：page {p}。包含性質被破壞：{n} 個 page（{miss}）在 {k} 個 frame 的記憶體中，卻不在 {k1} 個 frame 的記憶體中。較大的記憶體不再是超集合，所以可能在較小的記憶體不出錯的地方出錯。目前累計錯誤：{k} 個 frame {sf} 次，{k1} 個 frame {bf} 次。',
    'step.bigFaultViolation':
      '第 {i} 次參照：page {p} 在 {k} 個 frame 時在記憶體中，在 {k1} 個 frame 時卻不在：較大的記憶體發生錯誤，較小的卻沒有，這是一次多出來的錯誤。這之所以可能，是因為包含性質被破壞了：{k} 個 frame 的記憶體裡有 {miss}，{k1} 個 frame 的記憶體卻沒有。目前累計錯誤：{k} 個 frame {sf} 次，{k1} 個 frame {bf} 次。',
    'algo.label': '策略',
    'algo.fifo': 'FIFO',
    'algo.lru': 'LRU',
    'algo.opt': 'OPT',
    'preset.label': '範例',
    'chart.title': 'Page fault 次數相對於 frame 數',
    'chart.x': 'Frame 數',
    'chart.y': 'Page fault 次數',
    'table.title': '各 frame 數的錯誤次數',
    'table.algo': '策略',
    'table.up': '比 {n} 個 frame 時更多錯誤',
    'table.up1': '比 1 個 frame 時更多錯誤',
    'table.none': '沒有異常：曲線從不上升。',
    'table.found': '在 {frames} 個 frame 時出現異常。',
    'inc.title': '每次參照後的記憶體內容',
    'inc.small': '{n} 個 frame',
    'inc.big': '{k1} 個 frame',
    'inc.fault': '錯誤',
    'inc.hit': '命中',
    'inc.missing': '不在較大的記憶體中',
    'inc.empty': '空',
    'inc.next': '下一個逐出',
    'inc.order': 'page 依置換順序排列：第一個會最先被逐出。',
    'inc.faults': '目前累計錯誤：{n}',
    'in.pages': '參照字串（page number 0–99，最多 {max} 個）',
    'in.apply': '套用',
    'in.k': '比較 k 與 k + 1 個 frame，k =',
    'in.find': '尋找會出現異常的字串',
    'in.found': '隨機試了 {n} 個字串後找到：FIFO 在 {frames} 個 frame 時出現異常。',
    'in.notFound': '這次搜尋沒有找到異常的字串；請再試一次。',
    'exp.title': '實驗',
    'exp.desc':
      '{strings} 個長度 {length}、使用 {alphabet} 種 page 的隨機字串，每個都用 1–{maxFrames} 個 frame 執行。有多少至少出現一次異常？',
    'exp.count': '{total} 個中有 {n} 個',
    'mark.bigFault': '較大記憶體多出的錯誤',
    'mark.violation': '違反包含性質',
  },
});

export type StringKey = keyof (typeof strings)['en'];
