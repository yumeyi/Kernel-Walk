import type { Localized } from '@/i18n/locales';
import type { MechId } from './model';

/** Guided questions: each one switches to a mechanism and selects the stage that answers it. */
export interface Tour {
  id: string;
  question: Localized;
  mech: MechId;
  select: string;
}

export const PRESETS: Tour[] = [
  {
    id: 'irq',
    question: {
      en: 'Why must a lock shared with an interrupt handler also disable interrupts?',
      'zh-TW': '為什麼與 ISR 共用的鎖，也要同時關閉中斷？',
    },
    mech: 'spinlock',
    select: 'sl-disable',
  },
  {
    id: 'sleep',
    question: {
      en: 'What goes wrong if a spinlock holder sleeps?',
      'zh-TW': '持有自旋鎖的程式碼睡眠了會怎樣？',
    },
    mech: 'spinlock',
    select: 'sl-critical',
  },
  {
    id: 'syscall',
    question: {
      en: 'Why does an uncontended pthread mutex need no system call?',
      'zh-TW': '為什麼沒有競爭的 pthread 互斥鎖不需要系統呼叫？',
    },
    mech: 'futex',
    select: 'fx-fast',
  },
  {
    id: 'lost',
    question: {
      en: 'How does futex avoid a lost wakeup between the failed CAS and the sleep?',
      'zh-TW': 'futex 如何避免「CAS 失敗」與「進入睡眠」之間的喚醒遺失？',
    },
    mech: 'futex',
    select: 'fx-queue',
  },
  {
    id: 'grace',
    question: {
      en: 'When can the old object in RCU finally be freed?',
      'zh-TW': 'RCU 裡的舊物件什麼時候才能釋放？',
    },
    mech: 'rcu',
    select: 'rcu-grace',
  },
  {
    id: 'event',
    question: {
      en: 'How many waiters does SetEvent release on a manual-reset event?',
      'zh-TW': '手動重設事件上呼叫 SetEvent，會釋放幾個等待者？',
    },
    mech: 'windows',
    select: 'win-release',
  },
];
