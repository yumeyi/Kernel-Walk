import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'view.label': 'View',
    'view.conditions': 'Four conditions',
    'view.order': 'Lock order',
    'cond.title': 'Which condition do you break?',
    'cond.technique': 'Technique',
    'cond.cost': 'Cost',
    'cond.used': 'In practice',
    'cond.practical': 'the common choice',
    'cond.hint': 'Select a condition.',
    'graph.label':
      'Lock-order graph: each arrow x to y means a thread takes lock y while holding lock x. A cycle of arrows is a potential deadlock.',
    'order.case': 'Code to analyze',
    'order.original': 'Original code: {note}',
    'order.appliedNote':
      'With the global order applied, every thread takes its locks in alphabetical order.',
    'order.apply': 'Apply one global order (a < b < c < d)',
    'order.threads': 'Lock sequence per thread',
    'order.cycle':
      'Cycle found: {path}. If the threads each end up holding one lock of the cycle while waiting for the next, none of them can continue.',
    'order.nocycle': 'No cycle: with this lock order no deadlock between these locks is possible.',
    'order.against': 'Edges against the order: {n}',
    'order.note': 'Edge x → y: some thread takes y while holding x. Thick arrows are on the cycle.',
    'panel.tour': 'Questions',
    'tour.intro': 'Each question selects the item that answers it.',
  },
  'zh-TW': {
    'view.label': '檢視',
    'view.conditions': '四個條件',
    'view.order': '鎖順序',
    'cond.title': '你要打破哪一個條件？',
    'cond.technique': '技巧',
    'cond.cost': '代價',
    'cond.used': '實務上',
    'cond.practical': '最常用的選擇',
    'cond.hint': '請選擇一個條件。',
    'graph.label':
      '鎖順序圖：每個由 x 指向 y 的箭頭，表示某個執行緒在持有鎖 x 時取得鎖 y。箭頭形成的環就是潛在的死結。',
    'order.case': '要分析的程式',
    'order.original': '原始程式：{note}',
    'order.appliedNote': '套用全域順序後，每個執行緒都依字母順序取鎖。',
    'order.apply': '套用一個全域順序（a < b < c < d）',
    'order.threads': '各執行緒的鎖順序',
    'order.cycle':
      '找到環：{path}。如果各執行緒最後各自握著環上的一把鎖、又在等下一把，就沒有人能繼續。',
    'order.nocycle': '沒有環：依照這個鎖順序，這些鎖之間不可能發生死結。',
    'order.against': '違反順序的邊：{n}',
    'order.note': '邊 x → y：某個執行緒在持有 x 時取得 y。粗箭頭在環上。',
    'panel.tour': '問題',
    'tour.intro': '每個問題會選取能回答它的項目。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
