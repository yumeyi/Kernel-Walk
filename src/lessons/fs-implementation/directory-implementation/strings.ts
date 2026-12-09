import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'linear.init':
      'Linear list: the directory’s {n} entries sit one after another in blocks of {b}. To find “{name}” we compare names from the start.',
    'linear.init.one':
      'Linear list: the directory’s 1 entry sits in a block of {b}. To find “{name}” we compare names from the start.',
    'linear.cmp': 'Compare with entry {i} (“{entry}”).',
    'linear.found': 'Found after {n} comparisons; blocks read: {reads}.',
    'linear.found.one': 'Found at the first comparison; blocks read: {reads}.',
    'linear.miss':
      'Not found: all {compares} entries were compared (blocks read: {reads}). A miss is the worst case.',
    'hash.init':
      'Hash table: {m} buckets, each a chain of entries. The chains are short only if the hash spreads the names evenly; with this simple hash some buckets can stay empty while others get several entries. We hash the name and look only in that bucket.',
    'hash.compute':
      'hash(“{name}”) = {h}; {h} mod {m} = bucket {bucket}. One block read gets the bucket.',
    'hash.cmp': 'Compare with chain entry {pos} (“{entry}”).',
    'hash.found': 'Found after {n} comparisons in one bucket, {reads} block read.',
    'hash.found.one': 'Found at the first comparison in one bucket, {reads} block read.',
    'hash.miss': 'Not found after checking the whole chain ({n} comparisons), {reads} block read.',
    'hash.miss.one': 'Not found after checking the whole chain (1 comparison), {reads} block read.',
    'hash.missEmpty':
      'Bucket {bucket} is empty: the name is not there, with no comparison at all ({reads} block read).',
    'btree.init':
      'B+ tree: keys stay sorted; every node has up to {f} children, so {n} entries fit in a tree of height {h}.',
    'btree.init.one':
      'B+ tree: keys stay sorted; every node has up to {f} children, so 1 entry fits in a tree of height {h}.',
    'btree.node':
      'Level {level} of {h}: read the node and binary-search its keys (about {c} comparisons) to pick the child.',
    'btree.leaf':
      'Level {level} of {h} (leaf): read the leaf and search it (about {c} comparisons).',
    'btree.found': 'Found after about {compares} comparisons and {n} node reads — one per level.',
    'btree.found.one':
      'Found after about {compares} comparisons and 1 node read — the tree has a single level.',
    'btree.miss':
      'Not found: the leaf does not contain the key (about {compares} comparisons, node reads: {n}).',
    'method.label': 'Directory format',
    'method.linear': 'Linear list',
    'method.hash': 'Hash table',
    'method.btree': 'B+ tree',
    'in.n': 'Entries in the directory',
    'in.k': 'Name to find (f_k; 0 = missing name)',
    'preset.label': 'Example',
    'stat.compares': 'Comparisons',
    'stat.reads': 'Block reads',
    'stage.entries': 'Directory entries',
    'stage.buckets': 'Buckets (chain length)',
    'stage.bucketTip': 'bucket {i}: {n} entries',
    'stage.bucketTip.one': 'bucket {i}: 1 entry',
    'stage.levels': 'Tree levels (nodes per level)',
    'stage.level': 'Level {i}: {n} nodes',
    'stage.level.one': 'Level {i}: 1 node',
    'panel.compare': 'Cost comparison',
    'cmp.method': 'Method',
    'cmp.note':
      'Hash tables give the fastest exact-name lookup but no ordering, and growing them means rehashing. B+ trees stay balanced, support ordered listing and scale to millions of entries.',
  },
  'zh-TW': {
    'linear.init':
      '線性串列：目錄的 {n} 個項目一個接一個放在每塊 {b} 個的區塊中。要找「{name}」，就從頭開始逐一比較名稱。',
    'linear.cmp': '與第 {i} 個項目（「{entry}」）比較。',
    'linear.found': '比較 {n} 次後找到，讀了 {reads} 個區塊。',
    'linear.miss':
      '找不到：比較了全部 {compares} 個項目，讀了 {reads} 個區塊。找不到是最糟的情況。',
    'hash.init':
      '雜湊表：{m} 個桶，每個桶是一條項目鏈。只有雜湊函數把名稱平均分散時，每條鏈才會很短；用這個簡單的雜湊，可能有些桶是空的，另一些卻有好幾個項目。我們對名稱做雜湊，只在那個桶裡找。',
    'hash.compute': 'hash(「{name}」) = {h}；{h} mod {m} = 桶 {bucket}。讀一個區塊就取得這個桶。',
    'hash.cmp': '與鏈上第 {pos} 個項目（「{entry}」）比較。',
    'hash.found': '在一個桶內比較 {n} 次後找到，讀了 {reads} 個區塊。',
    'hash.miss': '檢查完整條鏈（{n} 次比較）後找不到，讀了 {reads} 個區塊。',
    'hash.missEmpty': '桶 {bucket} 是空的：不必比較就知道名稱不存在（讀了 {reads} 個區塊）。',
    'btree.init':
      'B+ 樹：鍵值保持排序；每個節點最多有 {f} 個子節點，所以 {n} 個項目的樹只有 {h} 層深。',
    'btree.node':
      '第 {level} 層（共 {h} 層）：讀取節點並對鍵值做二分搜尋（約 {c} 次比較）來選出子節點。',
    'btree.leaf': '第 {level} 層（共 {h} 層，葉節點）：讀取葉節點並在其中搜尋（約 {c} 次比較）。',
    'btree.found': '約比較 {compares} 次、讀了 {n} 個節點後找到，每層一個。',
    'btree.miss': '找不到：葉節點中沒有這個鍵值（約 {compares} 次比較、讀了 {n} 個節點）。',
    'method.label': '目錄格式',
    'method.linear': '線性串列',
    'method.hash': '雜湊表',
    'method.btree': 'B+ 樹',
    'in.n': '目錄中的項目數',
    'in.k': '要找的名稱（f_k；0 表示不存在的名稱）',
    'preset.label': '範例',
    'stat.compares': '比較次數',
    'stat.reads': '區塊讀取次數',
    'stage.entries': '目錄項目',
    'stage.buckets': '桶（鏈長度）',
    'stage.bucketTip': '桶 {i}：{n} 個項目',
    'stage.levels': '樹的層（每層節點數）',
    'stage.level': '第 {i} 層：{n} 個節點',
    'panel.compare': '成本比較',
    'cmp.method': '方法',
    'cmp.note':
      '雜湊表對「完全相符的名稱」查找最快，但沒有順序，擴大時還要重新雜湊。B+ 樹保持平衡、支援依序列出，並能擴充到數百萬個項目。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
