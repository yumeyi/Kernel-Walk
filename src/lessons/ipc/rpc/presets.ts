import type { Localized } from '@/i18n/locales';
import type { Action, Semantics } from './engine';

const inc = (fault: Action['fault']): Action => ({ op: 'increment', fault });

export const PRESETS: { id: string; label: Localized; semantics: Semantics; actions: Action[] }[] =
  [
    {
      id: 'rerun',
      label: {
        en: 'At-least-once: a lost reply runs the increment twice',
        'zh-TW': '至少一次：回覆遺失，遞增被執行兩次',
      },
      semantics: 'atLeastOnce',
      actions: [inc('none'), inc('lostReply')],
    },
    {
      id: 'cached',
      label: {
        en: 'At-most-once: the reply cache absorbs the retry',
        'zh-TW': '至多一次：回覆快取擋下了重送',
      },
      semantics: 'atMostOnce',
      actions: [inc('none'), inc('lostReply')],
    },
    {
      id: 'idempotent',
      label: { en: 'Idempotent get(): retrying is harmless', 'zh-TW': '冪等的 get()：重送無害' },
      semantics: 'atLeastOnce',
      actions: [inc('none'), { op: 'getBalance', fault: 'lostReply' }],
    },
    {
      id: 'empty',
      label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' },
      semantics: 'atLeastOnce',
      actions: [],
    },
  ];
