import type { Localized } from '@/i18n/locales';
import type { BurstInput } from './engine';

export interface BurstPreset {
  id: string;
  label: Localized;
  input: BurstInput;
}

export const PRESETS: BurstPreset[] = [
  {
    id: 'textbook',
    label: {
      en: 'Short bursts, then long ones (α = 0.5, τ₀ = 12)',
      'zh-TW': '先短後長的 burst（α = 0.5, τ₀ = 12）',
    },
    input: { alpha: 0.5, tau0: 12, bursts: [4, 6, 3, 5, 15, 16, 15] },
  },
  {
    id: 'alpha-zero',
    label: {
      en: 'α = 0 (freeze initial guess τ₀)',
      'zh-TW': 'α = 0（鎖死初始猜測 τ₀）',
    },
    input: { alpha: 0, tau0: 12, bursts: [4, 6, 3, 5, 15, 16, 15] },
  },
  {
    id: 'alpha-one',
    label: {
      en: 'α = 1 (memoryless: τₙ₊₁ = tₙ)',
      'zh-TW': 'α = 1（只看上一次：τₙ₊₁ = tₙ）',
    },
    input: { alpha: 1, tau0: 12, bursts: [4, 6, 3, 5, 15, 16, 15] },
  },
  {
    id: 'spike',
    label: {
      en: 'Smoothing an outlier spike (α = 0.25)',
      'zh-TW': '平滑單次異常長 burst（α = 0.25）',
    },
    input: { alpha: 0.25, tau0: 6, bursts: [5, 6, 5, 25, 6, 5, 6, 5] },
  },
];
