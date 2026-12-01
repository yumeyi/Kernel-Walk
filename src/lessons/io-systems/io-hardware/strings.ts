import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'mode.label': 'Topic',
    'mode.bus': 'CPU to device',
    'mode.regs': 'Controller registers',
    'mode.addr': 'Port vs memory mapped',
    'diagram.bus':
      'CPU, bus, memory, device controller, interrupt line, device cable and device, connected by arrows.',
    'diagram.regs':
      'The driver, the status, control, data-out and data-in registers, and the controller logic, connected by arrows.',
    'diagram.addr':
      'A CPU access reaching controller registers either through I/O instructions and the port space, or through loads and stores and the physical address space.',
    'detail.hint': 'Select a box to see what it is, how it works and what to watch for.',
    'detail.what': 'What it is',
    'detail.how': 'How it works',
    'detail.watch': 'Worth knowing',
    'detail.flows': 'Arrows from and to this box',
    'panel.tour': 'Questions',
    'panel.flows': 'All arrows',
    'tour.intro': 'Pick a question; the diagram shows the answer.',
    'flows.intro': 'Every arrow of the selected topic, in words.',
    'version.bus':
      'Simplified: real machines add a memory controller and bridges; PCI Express (links and switches) replaced the shared PCI bus.',
    'version.regs':
      'A generic controller in the style of the classic textbook handshake; real register layouts are device-specific.',
    'version.addr':
      'x86 has both address spaces (IN/OUT and MMIO); ARM and RISC-V are memory-mapped only. Linux names: inb/outb, ioremap, readl/writel.',
  },
  'zh-TW': {
    'mode.label': '主題',
    'mode.bus': '從 CPU 到裝置',
    'mode.regs': '控制器暫存器',
    'mode.addr': '埠映射與記憶體映射',
    'diagram.bus': 'CPU、匯流排、記憶體、裝置控制器、中斷線、裝置連接線與裝置，以箭頭連接。',
    'diagram.regs': '驅動程式、狀態、控制、data-out、data-in 暫存器與控制器邏輯，以箭頭連接。',
    'diagram.addr':
      'CPU 的存取到達控制器暫存器的兩條路：經由 I/O 指令與埠空間，或經由 load/store 與實體位址空間。',
    'detail.hint': '選取一個方塊，查看它是什麼、如何運作，以及要注意什麼。',
    'detail.what': '它是什麼',
    'detail.how': '如何運作',
    'detail.watch': '值得知道',
    'detail.flows': '連到這個方塊的箭頭',
    'panel.tour': '問題',
    'panel.flows': '所有箭頭',
    'tour.intro': '選一個問題，圖會顯示答案。',
    'flows.intro': '用文字列出所選主題的每一條箭頭。',
    'version.bus':
      '簡化版：實際機器還有記憶體控制器與橋接器；PCI Express（連結與交換器）已取代共用的 PCI 匯流排。',
    'version.regs': '採經典教科書交握方式的通用控制器；實際的暫存器配置因裝置而異。',
    'version.addr':
      'x86 兩種位址空間都有（IN/OUT 與 MMIO）；ARM 與 RISC-V 只有記憶體映射。Linux 的名稱：inb/outb、ioremap、readl/writel。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
