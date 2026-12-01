import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'mode.label': 'Topic',
    'mode.layout': 'Formatting and partitions',
    'mode.boot': 'Boot structures',
    'mode.badblock': 'Bad blocks',
    'diagram.layout':
      'From physical formatting to partitions, file systems and volumes, connected by arrows.',
    'diagram.boot':
      'Where the firmware finds boot code on a disk: the MBR on legacy BIOS, the GPT and EFI System Partition on UEFI.',
    'diagram.badblock':
      'A bad sector, spare sectors, sparing and slipping, and what the operating system sees.',
    'detail.hint': 'Select a box to see what it is, how it works and what to watch for.',
    'detail.what': 'What it is',
    'detail.how': 'How it works',
    'detail.watch': 'Worth knowing',
    'detail.flows': 'Arrows from and to this box',
    'panel.tour': 'Questions',
    'panel.flows': 'All arrows',
    'tour.intro': 'Pick a question; the diagram shows the answer.',
    'flows.intro': 'Every arrow of the selected topic, in words.',
    'version.layout':
      'GPT is the standard on current PCs and servers; MBR is the legacy format, still found on small or old disks.',
    'version.boot':
      'Both the legacy BIOS path and the UEFI path are shown; the boot sequence after the loader is a separate lesson.',
    'version.badblock':
      'Done inside the drive’s controller; SSDs do the equivalent in their translation layer.',
  },
  'zh-TW': {
    'mode.label': '主題',
    'mode.layout': '格式化與分割區',
    'mode.boot': '開機相關結構',
    'mode.badblock': '壞區塊',
    'diagram.layout': '從實體格式化到分割區、檔案系統與磁碟區，以箭頭連接。',
    'diagram.boot':
      '韌體在磁碟上的哪裡找到開機程式碼：傳統 BIOS 用 MBR，UEFI 用 GPT 與 EFI 系統分割區。',
    'diagram.badblock': '壞磁區、備用磁區、替補與滑移，以及作業系統看到的樣子。',
    'detail.hint': '選取一個方塊，查看它是什麼、如何運作，以及要注意什麼。',
    'detail.what': '它是什麼',
    'detail.how': '如何運作',
    'detail.watch': '值得知道',
    'detail.flows': '連到這個方塊的箭頭',
    'panel.tour': '問題',
    'panel.flows': '所有箭頭',
    'tour.intro': '選一個問題，圖會顯示答案。',
    'flows.intro': '用文字列出所選主題的每一條箭頭。',
    'version.layout': 'GPT 是目前 PC 與伺服器的標準；MBR 是傳統格式，在小型或舊的磁碟上仍看得到。',
    'version.boot': '同時顯示傳統 BIOS 與 UEFI 兩條路徑；載入器之後的開機流程是另一課。',
    'version.badblock': '在硬碟的控制器中完成；SSD 則在它的轉譯層中做同樣的事。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
