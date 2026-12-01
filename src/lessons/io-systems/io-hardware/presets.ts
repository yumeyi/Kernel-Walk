import type { Localized } from '@/i18n/locales';
import type { Mode } from './model';

/** Guided questions: each switches the view and selects the box that answers it. */
export interface Tour {
  id: string;
  question: Localized;
  mode: Mode;
  select: string;
}

export const PRESETS: Tour[] = [
  {
    id: 'what-is-controller',
    question: {
      en: 'What is a device controller, and why does the OS talk to it instead of the device?',
      'zh-TW': '什麼是裝置控制器？為什麼作業系統是和它而不是和裝置溝通？',
    },
    mode: 'bus',
    select: 'b-ctrl',
  },
  {
    id: 'bus-hierarchy',
    question: {
      en: 'Is the system bus still one shared set of wires?',
      'zh-TW': '系統匯流排現在還是一組共用的線路嗎？',
    },
    mode: 'bus',
    select: 'b-bus',
  },
  {
    id: 'send-byte',
    question: {
      en: 'In what order does a driver use the registers to send one byte?',
      'zh-TW': '驅動程式要送出一個位元組時，以什麼順序使用這些暫存器？',
    },
    mode: 'regs',
    select: 'r-driver',
  },
  {
    id: 'read-twice',
    question: {
      en: 'Why must a driver not read the data-in register twice just to check it?',
      'zh-TW': '為什麼驅動程式不能為了確認而讀兩次 data-in 暫存器？',
    },
    mode: 'regs',
    select: 'r-din',
  },
  {
    id: 'port-vs-memory',
    question: {
      en: 'What does port-mapped I/O need that memory-mapped I/O does not?',
      'zh-TW': '埠映射 I/O 需要什麼是記憶體映射 I/O 不需要的？',
    },
    mode: 'addr',
    select: 'a-pio',
  },
  {
    id: 'why-volatile',
    question: {
      en: 'Why is a plain C pointer not enough for a memory-mapped register?',
      'zh-TW': '為什麼對記憶體映射暫存器來說，一般的 C 指標還不夠？',
    },
    mode: 'addr',
    select: 'a-guard',
  },
];
