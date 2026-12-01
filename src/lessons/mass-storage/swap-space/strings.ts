import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'mode.label': 'Topic',
    'mode.where': 'Where swap lives',
    'mode.map': 'The swap map',
    'mode.when': 'What goes to swap',
    'diagram.where': 'RAM, swap partition, swap file, file system and disk, connected by arrows.',
    'diagram.map':
      'A page table entry, the swap map with its counters, swap slots, and a page shared after fork.',
    'diagram.when':
      'Memory reclaim and the kinds of pages: anonymous, clean file-backed and dirty file-backed.',
    'detail.hint': 'Select a box to see what it is, how it works and what to watch for.',
    'detail.what': 'What it is',
    'detail.how': 'How it works',
    'detail.watch': 'Worth knowing',
    'detail.flows': 'Arrows from and to this box',
    'panel.tour': 'Questions',
    'panel.flows': 'All arrows',
    'tour.intro': 'Pick a question; the diagram shows the answer.',
    'flows.intro': 'Every arrow of the selected topic, in words.',
    'version.where':
      'Linux (swapon, swap partitions and files; swap files on Btrfs since 5.0) and Windows (pagefile.sys).',
    'version.map':
      'Modeled on the textbook’s swap map and Linux’s swap_map (through 7.0); details differ between systems.',
    'version.when':
      'Applies to Linux and most Unix systems; Windows has the equivalent with its page file.',
  },
  'zh-TW': {
    'mode.label': '主題',
    'mode.where': '交換空間放在哪裡',
    'mode.map': '交換映射表',
    'mode.when': '哪些會被換出',
    'diagram.where': 'RAM、交換分割區、交換檔、檔案系統與磁碟，以箭頭連接。',
    'diagram.map': 'page-table entry、帶有計數器的交換映射表、交換槽，以及 fork 之後共用的 page。',
    'diagram.when': '記憶體回收與各種 page：匿名 page、乾淨的檔案 page 與髒的檔案 page。',
    'detail.hint': '選取一個方塊，查看它是什麼、如何運作，以及要注意什麼。',
    'detail.what': '它是什麼',
    'detail.how': '如何運作',
    'detail.watch': '值得知道',
    'detail.flows': '連到這個方塊的箭頭',
    'panel.tour': '問題',
    'panel.flows': '所有箭頭',
    'tour.intro': '選一個問題，圖會顯示答案。',
    'flows.intro': '用文字列出所選主題的每一條箭頭。',
    'version.where':
      'Linux（swapon、交換分割區與檔案；Btrfs 自 5.0 起支援交換檔）與 Windows（pagefile.sys）。',
    'version.map': '依據教科書的交換映射表與 Linux 7.0 以前的 swap_map；細節因系統而異。',
    'version.when': '適用於 Linux 與多數 Unix 系統；Windows 以 page file 提供對應的機制。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
