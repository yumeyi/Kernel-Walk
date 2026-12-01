import type { Localized } from '@/i18n/locales';
import type { DeterministicInput, EvalMode, QueueingInput } from './engine';

export interface EvalPreset {
  id: string;
  label: Localized;
  mode: EvalMode;
  queueing: QueueingInput;
  deterministic: DeterministicInput;
}

export const PRESETS: EvalPreset[] = [
  {
    id: 'little',
    label: {
      en: "Little's law (λ = 6, W = 3 s)",
      'zh-TW': '利特爾法則（λ = 6, W = 3 s）',
    },
    mode: 'queueing',
    queueing: { lambda: 6, waitSec: 3, mu: 10 },
    deterministic: { bursts: [16, 2, 7, 26, 4], quantum: 4 },
  },
  {
    id: 'mm1-knee',
    label: {
      en: 'M/M/1 latency knee near saturation (ρ = 90%)',
      'zh-TW': 'M/M/1 接近飽和時的延遲飆升（ρ = 90%）',
    },
    mode: 'queueing',
    queueing: { lambda: 9, waitSec: 1, mu: 10 },
    deterministic: { bursts: [16, 2, 7, 26, 4], quantum: 4 },
  },
  {
    id: 'deterministic',
    label: {
      en: 'Deterministic modeling (16, 2, 7, 26, 4 · q = 4)',
      'zh-TW': '確定性模型範例（16, 2, 7, 26, 4 · q = 4）',
    },
    mode: 'deterministic',
    queueing: { lambda: 6, waitSec: 3, mu: 10 },
    deterministic: { bursts: [16, 2, 7, 26, 4], quantum: 4 },
  },
  {
    id: 'convoy-deterministic',
    label: {
      en: 'Convoy workload (30, 2, 2, 2, 2 · q = 4)',
      'zh-TW': '護航負載比較（30, 2, 2, 2, 2 · q = 4）',
    },
    mode: 'deterministic',
    queueing: { lambda: 6, waitSec: 3, mu: 10 },
    deterministic: { bursts: [30, 2, 2, 2, 2], quantum: 4 },
  },
];
