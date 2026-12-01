import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'mode.label': 'System',
    'mode.linux': 'Linux',
    'mode.windows': 'Windows',
    'mode.compress': 'Memory compression',
    'diagram.linux':
      'Linux memory reclaim: free pages, active and inactive lists, kswapd and swap, connected by arrows.',
    'diagram.windows':
      'Windows memory manager: working sets, standby, modified, free and zeroed lists and the page file, connected by arrows.',
    'diagram.compress':
      'Memory compression: uncompressed RAM, the compressor, the compressed store and disk, connected by arrows.',
    'detail.hint': 'Select a box to see what it is, how it works and what to watch for.',
    'detail.what': 'What it is',
    'detail.how': 'How it works',
    'detail.watch': 'Worth knowing',
    'detail.flows': 'Arrows from and to this box',
    'panel.tour': 'Questions',
    'panel.flows': 'All arrows',
    'tour.intro': 'Pick a question; the diagram shows the answer.',
    'flows.intro': 'Every arrow of the selected system, in words.',
    'version.linux':
      'Linux 5.9 and later (6.x/7.x); details vary by version and configuration. Many distributions enable the optional MGLRU, which replaces the two lists.',
    'version.windows': 'Windows 10 and later; details vary by version.',
    'version.compress': 'Linux zswap and zram, Windows 10+ memory compression, macOS compressor.',
  },
  'zh-TW': {
    'mode.label': '系統',
    'mode.linux': 'Linux',
    'mode.windows': 'Windows',
    'mode.compress': '記憶體壓縮',
    'diagram.linux':
      'Linux 的記憶體回收：free frame、活躍與非活躍串列、kswapd 與交換空間，以箭頭連接。',
    'diagram.windows':
      'Windows 記憶體管理員：工作集、standby、modified、空閒與已清零串列以及 page file，以箭頭連接。',
    'diagram.compress': '記憶體壓縮：未壓縮的 RAM、壓縮器、壓縮儲存區與磁碟，以箭頭連接。',
    'detail.hint': '選取一個方塊，查看它是什麼、如何運作，以及要注意什麼。',
    'detail.what': '它是什麼',
    'detail.how': '如何運作',
    'detail.watch': '值得知道',
    'detail.flows': '連到這個方塊的箭頭',
    'panel.tour': '問題',
    'panel.flows': '所有箭頭',
    'tour.intro': '選一個問題，圖會顯示答案。',
    'flows.intro': '用文字列出所選系統的每一條箭頭。',
    'version.linux':
      'Linux 5.9 及之後（6.x/7.x）；細節依版本與設定而異。許多發行版會啟用可選的 MGLRU，它取代這兩條串列。',
    'version.windows': 'Windows 10 及之後；細節依版本而異。',
    'version.compress': 'Linux 的 zswap 與 zram、Windows 10 以後的記憶體壓縮、macOS 的壓縮器。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
