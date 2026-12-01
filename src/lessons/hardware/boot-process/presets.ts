import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  { id: 'uefi', label: { en: 'UEFI + GPT (modern PC)', 'zh-TW': 'UEFI + GPT（現代電腦）' } },
  { id: 'bios', label: { en: 'Legacy BIOS + MBR', 'zh-TW': '傳統 BIOS + MBR' } },
];
