import type { Localized } from '@/i18n/locales';

/** Short, distinct label for every function variant (used by the tabs and the comparison table). */
export const FUNC_LABELS: Record<string, Localized> = {
  'printf-tty': { en: 'printf to a terminal', 'zh-TW': 'printf 到終端機' },
  'printf-tty-later': { en: 'later printf, terminal', 'zh-TW': '之後的 printf（終端機）' },
  'printf-file': { en: 'printf to a file (buffered)', 'zh-TW': 'printf 到檔案（有緩衝）' },
  flush: { en: 'fflush(stdout)', 'zh-TW': 'fflush(stdout)' },
  'malloc-first': { en: 'First malloc', 'zh-TW': '第一次 malloc' },
  'malloc-small': { en: 'Small malloc', 'zh-TW': '小的 malloc' },
  'malloc-large': { en: 'Large malloc (1 MiB)', 'zh-TW': '大的 malloc（1 MiB）' },
  'free-large': { en: 'free of the 1 MiB block', 'zh-TW': 'free 1 MiB 的區塊' },
  'free-small': { en: 'free of a small block', 'zh-TW': 'free 小區塊' },
  abs: { en: 'abs()', 'zh-TW': 'abs()' },
  time: { en: 'time() (vDSO)', 'zh-TW': 'time()（vDSO）' },
  getpid: { en: 'getpid()', 'zh-TW': 'getpid()' },
  fopen: { en: 'fopen()', 'zh-TW': 'fopen()' },
  fread: { en: 'first fread()', 'zh-TW': '第一次 fread()' },
  fclose: { en: 'fclose()', 'zh-TW': 'fclose()' },
  sleep: { en: 'sleep(1)', 'zh-TW': 'sleep(1)' },
};

const TABS = [
  'printf-tty',
  'printf-file',
  'malloc-small',
  'malloc-large',
  'abs',
  'time',
  'fopen',
  'fread',
  'sleep',
] as const;

export const PRESETS: { id: string; label: Localized }[] = TABS.map((id) => ({
  id,
  label: FUNC_LABELS[id]!,
}));
