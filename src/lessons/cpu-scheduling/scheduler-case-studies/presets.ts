import type { Localized } from '@/i18n/locales';
import type { BandId, CaseOs, WinClass, WinRelative } from './model';

export interface CasePreset {
  id: string;
  question: Localized;
  os: CaseOs;
  band: BandId;
  winClass?: WinClass;
  winRel?: WinRelative;
  solRow?: number;
}

export const PRESETS: CasePreset[] = [
  {
    id: 'win-io-boost',
    question: {
      en: 'Windows: why does a foreground UI thread recover responsiveness after I/O wait?',
      'zh-TW': 'Windows：為什麼前景互動執行緒在等待 I/O 後能立刻取得較高優先權？',
    },
    os: 'windows',
    band: 'variable',
    winClass: 'normal',
    winRel: 'normal',
  },
  {
    id: 'win-realtime',
    question: {
      en: 'Windows: can a dynamic variable-class boost push a thread into real-time (16–31)?',
      'zh-TW': 'Windows：一般執行緒的動態提升會不會把它推入即時級（16–31）？',
    },
    os: 'windows',
    band: 'variable',
    winClass: 'high',
    winRel: 'normal',
  },
  {
    id: 'sol-cpu-hog',
    question: {
      en: 'Solaris: what happens in the TS table when a thread keeps exhausting its quantum?',
      'zh-TW': 'Solaris：當分時執行緒不斷用完整個配額時，派送表會如何調整它？',
    },
    os: 'solaris',
    band: 'ts-ia',
    solRow: 10,
  },
  {
    id: 'sol-interactive',
    question: {
      en: 'Solaris: how does Solaris prioritize interactive threads waking from I/O?',
      'zh-TW': 'Solaris：當執行緒從睡眠／I/O 醒來時，Solaris 如何加速互動回應？',
    },
    os: 'solaris',
    band: 'ts-ia',
    solRow: 4,
  },
];
