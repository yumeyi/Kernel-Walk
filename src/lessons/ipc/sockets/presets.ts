import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  { id: 'tcp', label: { en: 'TCP (stream)', 'zh-TW': 'TCP（串流）' } },
  { id: 'udp', label: { en: 'UDP (datagram)', 'zh-TW': 'UDP（資料報）' } },
  { id: 'backlog', label: { en: 'Full accept queue', 'zh-TW': 'accept 佇列已滿' } },
];
