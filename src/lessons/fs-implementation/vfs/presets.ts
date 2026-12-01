import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  { id: 'ext4', label: { en: 'ext4 (local disk)', 'zh-TW': 'ext4（本機磁碟）' } },
  { id: 'fat', label: { en: 'FAT (USB stick)', 'zh-TW': 'FAT（隨身碟）' } },
  { id: 'nfs', label: { en: 'NFS (network)', 'zh-TW': 'NFS（網路）' } },
];
